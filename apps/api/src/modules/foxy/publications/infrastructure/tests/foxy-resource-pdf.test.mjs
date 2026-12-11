import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { PDFDocument, PDFName, PDFArray, PDFRawStream, decodePDFRawStream } from 'pdf-lib';

async function renderer(){const api=await import("../resource-pdf.ts");assert.equal(typeof api.renderFoxyTextPdf,'function');return api.renderFoxyTextPdf;}
async function render(input,signal=new AbortController().signal,version){return (await renderer())(input,signal,version);}
async function inspect(bytes){
  const document=await PDFDocument.load(bytes), strings=[];
  for(const page of document.getPages()){
    const value=page.node.get(PDFName.of('Contents')), entries=value instanceof PDFArray?value.asArray():[value];
    for(const ref of entries){const stream=document.context.lookup(ref);if(!(stream instanceof PDFRawStream))continue;
      const decoded=Buffer.from(decodePDFRawStream(stream).decode()).toString('latin1');
      for(const match of decoded.matchAll(/<([0-9A-Fa-f]+)>\s*Tj/gu)) strings.push(new TextDecoder('windows-1252').decode(Buffer.from(match[1],'hex')));
    }
    assert.equal(page.node.get(PDFName.of('Annots')),undefined,'no external links or actions');
  }
  return {document,text:strings.join(' ')};
}

test('renders a legible synthetic multi-page PDF preserving Spanish content and digest',async()=>{
  const phrases=Array.from({length:220},(_,i)=>`Línea ${String(i).padStart(3,'0')} — educación, acción, pingüino, niño y ¿por qué?`);
  const result=await render({title:'Guía de revisión',markdown:phrases.join('\n')},undefined,'foxy-pdf-v2');
  assert.ok(result.bytes instanceof Uint8Array);assert.equal(result.digest,createHash('sha256').update(result.bytes).digest('hex'));
  assert.ok(Number.isSafeInteger(result.pageCount) && result.pageCount>1);assert.equal(typeof result.rendererVersion,'string');assert.ok(result.rendererVersion.length>0);
  const {document,text}=await inspect(result.bytes);assert.equal(document.getPageCount(),result.pageCount);
  for(const phrase of phrases)assert.ok(text.includes(phrase),phrase);
  assert.equal(document.catalog.get(PDFName.of('OpenAction')),undefined);assert.equal(document.catalog.get(PDFName.of('AA')),undefined);
});

test('long lines wrap without truncating or reordering text',async()=>{
  const words=Array.from({length:600},(_,i)=>`palabra${String(i).padStart(3,'0')}`),result=await render({title:'Extensión',markdown:words.join(' ')},undefined,'foxy-pdf-v2');
  const {text}=await inspect(result.bytes);let offset=0;
  for(const word of words){const index=text.indexOf(word,offset);assert.ok(index>=offset,word);offset=index+word.length;}
});

test('unsupported glyphs and over-limit or invalid resource input fail closed',async()=>{
  await renderer();
  for(const input of [{title:'Emoji 😀',markdown:'Texto'},{title:'Título',markdown:'Texto 😀'},
    {title:'x'.repeat(201),markdown:'Texto'},{title:'Título',markdown:'x'.repeat(50001)},{title:'',markdown:'Texto'},
    {title:'Título',markdown:'Texto\u0001'}]) for(const version of [undefined,'foxy-pdf-v2']) await assert.rejects(render(input,undefined,version));
});

test('abort prevents returning PDF',async()=>{
  await renderer();
  const controller=new AbortController();controller.abort();await assert.rejects(render({title:'Título',markdown:'Texto'},controller.signal));
});

test('renderer snapshots reviewed input before async work despite immediate caller mutation',async()=>{
  const fn=await renderer(),input={title:'Título revisado',markdown:'Contenido docente revisado'};
  const pending=fn(input,new AbortController().signal,'foxy-pdf-v2');
  input.title='Título alterado';input.markdown='X'.repeat(60000);
  const result=await pending,{text}=await inspect(result.bytes);
  assert.ok(text.includes('Título revisado'));assert.ok(text.includes('Contenido docente revisado'));
  assert.equal(text.includes('Título alterado'),false);assert.equal(text.includes('X'.repeat(100)),false);
  assert.equal(result.digest,createHash('sha256').update(result.bytes).digest('hex'));
});

test('rejects more than 100 pages even when content remains below character limit',async()=>{
  const fn=await renderer(), input={title:'Resumen',markdown:Array.from({length:5100},()=> 'x').join('\n')};
  assert.ok([...input.markdown].length<=50000);
  await assert.rejects(fn(input,new AbortController().signal,'foxy-pdf-v2'),error=>error?.code==='AI_INPUT_LIMIT');
});

test('long content within 100 pages returns a complete PDF',async()=>{
  const input={title:'Resumen',markdown:Array.from({length:4000},(_,i)=>`Línea ${i}`).join('\n')};
  assert.ok([...input.markdown].length<=50000);const result=await render(input,undefined,'foxy-pdf-v2');
  assert.ok(result.pageCount<=100);const {document,text}=await inspect(result.bytes);assert.equal(document.getPageCount(),result.pageCount);
  assert.ok(text.includes('Línea 0'));assert.ok(text.includes('Línea 3999'));
});

test('same reviewed resource produces identical PDF bytes and digest after clock advances',async t=>{
  const fn=await renderer();t.mock.timers.enable({apis:['Date'],now:Date.UTC(2026,9,31)});
  try {const input={title:'Mismo contenido',markdown:'Español, educación y acción.'};
    const first=await fn(input,new AbortController().signal);t.mock.timers.tick(2000);
    const second=await fn(input,new AbortController().signal);
    assert.equal(first.digest,second.digest);assert.deepEqual(first.bytes,second.bytes);
    const doc=await PDFDocument.load(first.bytes), doc2=await PDFDocument.load(second.bytes);
    assert.equal(doc.getAuthor(),doc2.getAuthor());assert.equal(doc.getCreator(),doc2.getCreator());
    assert.equal(String(doc.getAuthor() ?? '').includes('usuario sintético'),false);
  }finally{t.mock.timers.reset();}
});

test('new reviewed PDFs preserve reading order, semantic headings and readable notation', async () => {
  const markdown = String.raw`### Costo total

- El plan A cuesta **$300 + 50 \times v$**.
- El plan B cobra $80 por viaje.

##### Para repasar

Compará ambos costos.`;
  const result = await render({title:'Planes de viaje',markdown},undefined,'foxy-pdf-v2');
  const {document,text} = await inspect(result.bytes);
  assert.equal(result.rendererVersion,'foxy-pdf-v2');
  assert.equal(document.getTitle(),'Planes de viaje');
  assert.match(text,/Planes de viaje Costo total .*300 \+ 50 × v.*cobra \$80.*Para repasar Compará/u);
  assert.doesNotMatch(text,/\*\*|# Costo|\\times/);
  const root = document.catalog.lookup(PDFName.of('StructTreeRoot'));
  assert.ok(root);
  const [documentRef] = root.lookup(PDFName.of('K'), PDFArray).asArray();
  const structure = document.context.lookup(documentRef).lookup(PDFName.of('K'), PDFArray).asArray();
  const roles = structure.map(ref => document.context.lookup(ref).get(PDFName.of('S')).toString());
  assert.deepEqual(roles,['/Title','/H1','/L','/H2','/P']);
  assert.equal(document.catalog.get(PDFName.of('Lang')).decodeText(),'es');
});

test('an allocated foxy-pdf-v1 resource still reproduces its original bytes', async () => {
  const fn = await renderer();
  const input = {title:'Guía de revisión',markdown:'# Costo total\n\nUn viaje adicional suma 50 pesos.\n- Plan A'};
  const result = await fn(input, new AbortController().signal,'foxy-pdf-v1');
  assert.equal(result.rendererVersion,'foxy-pdf-v1');
  assert.equal(result.digest,'85aa3980145f0849240e32b3d880203e42f455b3500e857edc381e9632832fa0');
});


// ---- foxy-pdf-v3: la hoja FoxMind (DO-3). v1 y v2 se reproducen con sus propios bytes.
const planes={title:'Planes de viaje',markdown:'### Costo total\n\n- El plan A cuesta **$300 + 50 \\times v$**.\n- El plan B cobra $80 por viaje.\n\n##### Para repasar\n\nCompará ambos costos.'};

function hexText(hex, map){let out='';for(let i=0;i<hex.length;i+=4)out+=map.get(parseInt(hex.slice(i,i+4),16))??'';return out;}
function toUnicode(source){
  const map=new Map();
  for(const block of source.matchAll(/beginbfchar([\s\S]*?)endbfchar/gu))
    for(const m of block[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/gu)) map.set(parseInt(m[1],16),String.fromCodePoint(parseInt(m[2],16)));
  for(const block of source.matchAll(/beginbfrange([\s\S]*?)endbfrange/gu))
    for(const m of block[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/gu))
      for(let c=parseInt(m[1],16);c<=parseInt(m[2],16);c++) map.set(c,String.fromCodePoint(parseInt(m[3],16)+c-parseInt(m[1],16)));
  return map;
}
/** Texto de un PDF con tipografías incrustadas: lee los glifos y el mapa ToUnicode de cada fuente. */
async function sheetText(bytes){
  const document=await PDFDocument.load(bytes),fontNames=new Set(),words=[];
  for(const page of document.getPages()){
    const fonts=page.node.Resources().lookup(PDFName.of('Font')),maps=new Map();
    for(const [name,ref] of fonts.entries()){
      const font=document.context.lookup(ref);fontNames.add(document.context.lookup(font.get(PDFName.of('BaseFont'))).toString());
      maps.set(name.toString().slice(1),toUnicode(Buffer.from(decodePDFRawStream(document.context.lookup(font.get(PDFName.of('ToUnicode')))).decode()).toString('latin1')));
    }
    const value=page.node.get(PDFName.of('Contents')),entries=value instanceof PDFArray?value.asArray():[value];
    let current;
    for(const ref of entries){const stream=document.context.lookup(ref);
      const decoded=Buffer.from(decodePDFRawStream(stream).decode()).toString('latin1');
      for(const m of decoded.matchAll(/\/(\S+)\s+[\d.]+\s+Tf|<([0-9A-Fa-f]+)>\s*Tj/gu)){
        if(m[1])current=maps.get(m[1]);else words.push(hexText(m[2],current));}}
  }
  return {document,fontNames:[...fontNames].join(' '),text:words.join(' ')};
}

test('foxy-pdf-v3 es la versión vigente y dibuja la hoja FoxMind con sus tipografías',async()=>{
  const {FOXY_PDF_RENDERER_VERSION,canReplayFoxyPdf,isFoxyPdfVersion}=await import('../../domain/pdf-renderer-version.ts');
  assert.equal(FOXY_PDF_RENDERER_VERSION,'foxy-pdf-v3');
  for(const version of ['foxy-pdf-v1','foxy-pdf-v2','foxy-pdf-v3']){assert.equal(canReplayFoxyPdf(version),true,version);assert.equal(isFoxyPdfVersion(version),true,version);}
  const result=await render(planes),{document,fontNames,text}=await sheetText(result.bytes);
  assert.equal(result.rendererVersion,'foxy-pdf-v3');
  assert.equal(document.getTitle(),'Planes de viaje');assert.equal(document.getAuthor(),'FoxMind');
  assert.match(fontNames,/Nunito/u);assert.match(fontNames,/Literata/u);assert.doesNotMatch(fontNames,/Helvetica/u);
  assert.match(text,/Planes de viaje/u);assert.match(text,/Hoja 1 de 1/u);assert.match(text,/Costo total/u);
  assert.match(text,/50 × v/u,'la notación matemática se lee como en v2');assert.doesNotMatch(text,/\\times|\*\*/u);
  assert.ok(text.indexOf('Costo total')<text.indexOf('Para repasar'),'conserva el orden de lectura');
  assert.ok(Math.abs(document.getPage(0).getWidth()-595.28)<0.01,'A4');
});

test('foxy-pdf-v3 conserva el texto en varias hojas y numera «Hoja n de N»',async()=>{
  const words=Array.from({length:1800},(_,i)=>`palabra${String(i).padStart(4,'0')}`),
    result=await render({title:'Extensión',markdown:`## Parte uno\n\n${words.join(' ')}`}),{text}=await sheetText(result.bytes);
  assert.ok(result.pageCount>1);assert.match(text,new RegExp(`Hoja ${result.pageCount} de ${result.pageCount}`,'u'));
  const compact=text.replace(/-\s/gu,'').replace(/\s+/gu,' ');let offset=0;
  for(const word of [words[0],words[900],words[1799]]){const at=compact.indexOf(word,offset);assert.ok(at>=offset,word);offset=at;}
});

test('foxy-pdf-v3 rechaza el glifo sin tipografía en lugar de dibujar un signo de pregunta',async()=>{
  await assert.rejects(render({title:'Emoji 😀',markdown:'Texto'}));await assert.rejects(render({title:'Título',markdown:'Texto 😀'}));
});

test('foxy-pdf-v3 es reproducible y no cambia los bytes de v1 ni de v2',async()=>{
  const first=await render(planes),second=await render(planes);
  assert.equal(first.digest,second.digest);assert.deepEqual(first.bytes,second.bytes);
  const v2=await render(planes,undefined,'foxy-pdf-v2');
  assert.equal(v2.digest,'6e0a3e9fa2b924566af7fc7e35f166313f7f167f3e34358b7ee43d27961415f7','v2 conserva su digest');
  assert.notEqual(first.digest,v2.digest);
  // Quien cambie la hoja o las tipografías cambia estos bytes: tiene que subir la versión del renderizador (foxy-pdf-v4) en lugar de reescribir v3.
  assert.equal(first.digest,'5a96e54a0d47b8400eb73ebc2b1d0b7cda59d2b571f0aafb446933fda5a31451','v3 conserva su digest');
});

test('foxy-pdf-v3 sigue siendo un PDF etiquetado: árbol de estructura, contenido marcado, título e idioma',async()=>{
  const result=await render(planes),document=await PDFDocument.load(result.bytes);
  assert.equal(document.getTitle(),'Planes de viaje');
  for(const page of document.getPages()) assert.equal(page.node.get(PDFName.of('Annots')),undefined,'sin enlaces ni acciones');
  assert.match(document.catalog.get(PDFName.of('Lang')).decodeText(),/^es/u);
  assert.equal(document.catalog.lookup(PDFName.of('MarkInfo')).get(PDFName.of('Marked')).toString(),'true');
  assert.equal(document.catalog.lookup(PDFName.of('ViewerPreferences')).get(PDFName.of('DisplayDocTitle')).toString(),'true');
  const root=document.catalog.lookup(PDFName.of('StructTreeRoot'));
  assert.ok(root,'v3 lleva StructTreeRoot como v2');
  const [documentRef]=root.lookup(PDFName.of('K'),PDFArray).asArray();
  const kids=document.context.lookup(documentRef).lookup(PDFName.of('K'),PDFArray).asArray().map(ref=>document.context.lookup(ref));
  const roles=kids.map(kid=>kid.get(PDFName.of('S')).toString());
  assert.equal(roles[0],'/Title');
  for(const role of ['/H1','/L','/P']) assert.ok(roles.includes(role),`falta ${role}`);
  const list=kids[roles.indexOf('/L')].lookup(PDFName.of('K'),PDFArray).asArray().map(ref=>document.context.lookup(ref));
  assert.equal(list.length,2);
  for(const item of list){
    assert.equal(item.get(PDFName.of('S')).toString(),'/LI');
    assert.deepEqual(item.lookup(PDFName.of('K'),PDFArray).asArray().map(ref=>document.context.lookup(ref).get(PDFName.of('S')).toString()),['/Lbl','/LBody']);
  }
  const pages=document.getPages();
  assert.ok(root.lookup(PDFName.of('ParentTree')).lookup(PDFName.of('Nums'),PDFArray).size()>=pages.length*2);
  pages.forEach((page,index)=>assert.equal(page.node.get(PDFName.of('StructParents')).toString(),String(index)));
  const stream=pages.flatMap(page=>{const value=page.node.get(PDFName.of('Contents'));return value instanceof PDFArray?value.asArray():[value];})
    .map(ref=>{const raw=document.context.lookup(ref);return Buffer.from(decodePDFRawStream(raw).decode()).toString('latin1');}).join('\n');
  assert.match(stream,/\/(?:Title|H1|P|Lbl|LBody)\s*<<\s*\/MCID \d+\s*>>\s*BDC/u);
  assert.match(stream,/\/Artifact BMC/u);
});
test('foxy-pdf-v3 respeta el tope de hojas y de tamaño',async()=>{
  const result=await render({title:'Largo',markdown:Array.from({length:700},(_,i)=>`Párrafo ${i} con varias palabras para llenar renglones.\n`).join('\n')});
  assert.ok(result.pageCount>1&&result.pageCount<=100);assert.ok(result.bytes.length<=10*1024*1024);
});

test('foxy-pdf-v3 acepta la notación y los símbolos habituales sin rechazar el recurso',async()=>{
  const markdown='## Comparación ≤ y ≥\n\n- Si a ≠ b entonces a → b ← c.\n- Caso «A» — ¿cuánto? 25 % · 3 × 4 ÷ 2 ± 1\n\n> **Definición · Razón.** Cociente entre dos magnitudes.';
  const result=await render({title:'Símbolos ≤ ≥',markdown}),{text}=await sheetText(result.bytes);
  assert.match(text,/a ≠ b entonces a → b ← c/u);assert.match(text,/Comparación <= y >=/u);assert.match(text,/3 × 4 ÷ 2 ± 1/u);assert.match(text,/¿cuánto\? 25 %/u);
});

test('foxy-pdf-v3 no deja marcas del editor ni de Markdown sin soporte como texto literal',async()=>{
  const markdown='## Tema\n\nUna <span data-foxmind-ink="orange">idea</span> con [enlace](https://ejemplo.test/x), `código` y **término** con *énfasis*.\n\n- Punto con `a = 1`\n\n> **Definición · Razón.** Cociente entre *dos* magnitudes.';
  const result=await render({title:'Marcas',markdown}),{text}=await sheetText(result.bytes);
  assert.doesNotMatch(text,/<span|data-foxmind|https?:|\]\(|`/u);
  assert.match(text,/idea con enlace, código y término con énfasis ?\./u);assert.match(text,/Punto con a = 1/u);assert.match(text,/Cociente entre dos magnitudes/u);
});
