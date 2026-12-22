import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PDFDocument } from 'pdf-lib';
import { createFoxMindPdf } from '../apps/shared-ui/foxmind-pdf.ts';

// Corte 10, TASK-001, parte 10a (REQ-001): la hoja FoxMind de la maqueta con las reglas vigentes.
// La traza registra qué se escribió en cada hoja; no cambia el PDF.

const asset = name => new Uint8Array(readFileSync(new URL(`../apps/web/public/foxmind/${name}`, import.meta.url)));
const assets = () => ({
  nunitoRegular: asset('nunito-regular.woff'), nunitoHeavy: asset('nunito-extrabold.woff'),
  literataRegular: asset('literata-regular.woff'), literataSemibold: asset('literata-semibold.woff'),
  literataItalic: asset('literata-italic.woff'), watermarkPng: asset('foxmind-trazo-marca.png'),
});
const repeat = (text, times) => Array(times).fill(text).join(' ');
const frase = 'La membrana plasmática regula el intercambio de sustancias con el medio y protege a la célula.';
const documento = (sections) => ({ title: 'Dos maneras de dividirse', dek: 'Copias exactas o células nuevas.', objectives: ['Comparar las divisiones.'],
  sections, checks: [], sources: [] });
const compose = async (document, meta = {}) => {
  const trace = [];
  const bytes = await createFoxMindPdf(document, { kindLabel: 'Guía teórica', trail: ['Biología', 'Mitosis'], serial: '04', ...meta }, assets(), trace);
  return { pages: (await PDFDocument.load(bytes)).getPageCount(), trace };
};
const on = (trace, text) => trace.filter(entry => entry.text === text);

test('la franja, la cabecera de las hojas siguientes y el pie con «Hoja n de N»', async () => {
  const { pages, trace } = await compose(documento([{ heading: 'Largo', notes: [], blocks: [{ type: 'paragraph', text: repeat(frase, 60) }] }]));
  assert.ok(pages >= 2);
  // Hoja 1: la franja lleva la marca y el tipo con su número.
  assert.deepEqual(on(trace, 'FoxMind').filter(entry => entry.y < 60).map(entry => entry.page), [1]);
  assert.equal(on(trace, 'Guía teórica · N.º 04')[0].page, 1);
  // Hojas siguientes: el tipo y el título.
  for (let page = 2; page <= pages; page++) {
    assert.ok(trace.some(entry => entry.page === page && entry.y < 60 && entry.text === 'Guía teórica · N.º 04'), `cabecera de la hoja ${page}`);
    assert.ok(trace.some(entry => entry.page === page && entry.y < 60 && entry.text === 'Dos maneras de dividirse'), `título de la hoja ${page}`);
  }
  // Pie: título, FoxMind y «Hoja n de N»; ya no dice «Página».
  for (let page = 1; page <= pages; page++) {
    assert.equal(on(trace, `Hoja ${page} de ${pages}`)[0]?.page, page);
    assert.ok(trace.some(entry => entry.page === page && entry.y > 780 && entry.text === 'Dos maneras de dividirse'));
  }
  assert.equal(trace.some(entry => /^Página /u.test(entry.text)), false);
});

test('un bloque rotulado no se parte: pasa entero a la hoja siguiente', async () => {
  const { trace } = await compose(documento([{ heading: 'Un bloque al pie', notes: [], blocks: [
    { type: 'paragraph', text: repeat(frase, 16) },
    { type: 'warning', text: repeat('Un error frecuente es confundir difusión con transporte activo.', 18) },
  ] }]));
  const label = on(trace, 'OJO CON ESTO')[0];
  // Quedaba lugar para empezar el bloque al pie de la hoja 1, pero no para el bloque entero.
  const lastOnFirst = Math.max(...trace.filter(entry => entry.page === 1 && entry.y < 780).map(entry => entry.y));
  assert.ok(lastOnFirst < 771 - 90, `quedaba lugar en la hoja 1 (${lastOnFirst})`);
  assert.equal(label.page, 2);
  const lines = trace.filter(entry => entry.y > label.y && entry.x > 62 && entry.page !== label.page && /difusión|transporte|frecuente/u.test(entry.text));
  assert.deepEqual(lines, [], 'ninguna línea del bloque queda en otra hoja');
  assert.equal(trace.some(entry => /SIGUE/u.test(entry.text)), false);
});

test('un bloque más largo que una hoja sigue en la siguiente, rotulado «sigue»', async () => {
  // Lo guardado en Markdown no tiene el tope de 2400 caracteres del modelo: un bloque así puede llegar.
  const { trace } = await compose(documento([{ heading: 'Muy largo', notes: [], blocks: [{ type: 'key', text: repeat(frase, 70) }] }]));
  const first = on(trace, 'IDEA CLAVE')[0];
  const next = on(trace, 'IDEA CLAVE · SIGUE')[0];
  assert.ok(first && next);
  assert.equal(next.page, first.page + 1);
});

test('las notas van al margen, junto al bloque que usa el término, y el texto se angosta', async () => {
  const { trace } = await compose(documento([{ heading: 'Con glosario', notes: [{ term: 'Cromosoma', text: 'Estructura que guarda el ADN.' }], blocks: [
    { type: 'paragraph', text: repeat(frase, 3) },
    { type: 'paragraph', text: 'Cada cromosoma se copia antes de la división.' },
  ] }]));
  const note = on(trace, 'Cromosoma')[0];
  assert.ok(note.x > 595.28 - 62 - 130, 'la nota está en la columna del margen');
  const anchor = trace.find(entry => entry.text === 'Cada');
  assert.equal(note.page, anchor.page);
  assert.ok(Math.abs(note.y - anchor.y) < 30, 'a la altura del párrafo que usa el término');
  const body = trace.filter(entry => entry.page === anchor.page && entry.y > 200 && entry.y < 760 && entry.x < 400 && entry.text !== 'Cromosoma');
  assert.ok(body.every(entry => entry.x < 595.28 - 62 - 150), 'el texto no invade la columna');
});

test('la franja toma el color de la materia y el texto corrido sigue justificado', async () => {
  const source = readFileSync(new URL('../src/core/render/foxmind-pdf.ts', import.meta.url), 'utf8');
  assert.match(source, /color: color\(subject\)/u);
  assert.match(source, /justify: true/u);
  assert.match(source, /spanishHyphenationPoints/u);
  assert.doesNotMatch(source, /foxMindPalette\.sun\) \}\);/u, 'sin la banda tricolor anterior');
});

// Terminación del rediseño (D6): la descarga del navegador pone la etiqueta al costado, como la maqueta.
const lado = async (document, extra) => {
  const trace = [];
  const bytes = await createFoxMindPdf(document, { kindLabel: 'Guía teórica', trail: [] }, assets(), trace, { metadataDate: new Date(0), ...extra });
  return { bytes, trace };
};
const bloques = [
  { type: 'key', text: 'La mitosis conserva.' }, { type: 'definition', term: 'Meiosis', text: 'Divide a la mitad.' }, { type: 'example', text: 'Dos hermanos.' },
  { type: 'warning', text: 'No es doble.' }, { type: 'connection', text: 'Sirve después.' }, { type: 'check', question: '¿Cuántas?', answer: 'Cuatro.' }, { type: 'source', text: 'Apunte.' },
];

test('las etiquetas al costado son sólo del navegador y dicen lo mismo que la hoja publicada', async () => {
  const guia = documento([{ heading: 'Todos', notes: [], blocks: bloques }]);
  const publicada = await lado(guia), navegador = await lado(guia, { sideLabels: true });
  assert.ok(on(publicada.trace, 'IDEA CLAVE')[0], 'sin la opción, el rótulo sigue arriba');
  assert.equal(on(navegador.trace, 'IDEA CLAVE').length, 0);
  const junto = navegador.trace.map(entry => entry.text).join(' ').replace(/\s+/gu, ' ');
  for (const rotulo of ['Tu ruta', 'Idea clave', 'Definición · Meiosis', 'Ejemplo', 'Ojo con esto', 'Conexión', 'Para comprobar', 'Fuente', 'La mitosis conserva.', 'Respuesta: Cuatro.'])
    assert.ok(junto.includes(rotulo), rotulo);
  const palabra = texto => navegador.trace.find(entry => entry.text.includes(texto));
  assert.ok(palabra('mitosis').x > palabra('Idea').x + 70, 'el texto queda a la derecha de la etiqueta');
  assert.ok(Math.abs(palabra('mitosis').y - palabra('Idea').y) < 6, 'y a la misma altura');
  const navegadorFuente = readFileSync(new URL('../apps/shared-ui/foxmind-document-files.ts', import.meta.url), 'utf8');
  assert.match(navegadorFuente, /sideLabels: true/u);
  const servidor = readFileSync(new URL('../apps/api/src/modules/foxy/publications/infrastructure/resource-pdf-foxmind.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(servidor, /sideLabels/u, 'lo publicado (foxy-pdf-v3) no cambia de dibujo');
});

test('con la etiqueta al costado rige DO-4: el bloque no se parte y uno más largo que la hoja «sigue»', async () => {
  const { trace } = await lado(documento([{ heading: 'Al pie', notes: [], blocks: [
    { type: 'paragraph', text: repeat(frase, 16) }, { type: 'warning', text: repeat('Un error frecuente es confundir difusión con transporte activo.', 18) }] }]), { sideLabels: true });
  const paginas = new Set(trace.filter(entry => /difusión|transporte|frecuente|Ojo/u.test(entry.text)).map(entry => entry.page));
  assert.deepEqual([...paginas], [2]);
  const largo = await lado(documento([{ heading: 'Muy largo', notes: [], blocks: [{ type: 'key', text: repeat(frase, 90) }] }]), { sideLabels: true });
  const sigue = largo.trace.filter(entry => /sigue/u.test(entry.text));
  assert.ok(sigue.length >= 1);
  assert.ok(largo.trace.every(entry => entry.y < 842), 'nada queda fuera de la hoja');
});

test('la leyenda de un esquema no parte sus entradas y repite la marca de la figura', async () => {
  const items = Array.from({ length: 30 }, (_, index) => ({ mark: String(index + 1), title: `Parte${index + 1}`, text: repeat(frase, 2), source: `Origen${index + 1}` }));
  const { trace } = await lado(documento([{ heading: 'Qué dice cada parte', notes: [], blocks: [{ type: 'legend', items }] }]));
  for (const { title, source } of items) {
    const pagina = texto => trace.find(entry => entry.text.split(/\s/u).includes(texto))?.page;
    assert.ok(pagina(title), title);
    assert.equal(pagina(title), pagina(source), `${title} queda entera`);
  }
});
