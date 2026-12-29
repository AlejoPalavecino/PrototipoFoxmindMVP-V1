import test from 'node:test';
import assert from 'node:assert/strict';
import {
  foxMindDocumentToMarkdown, foxMindPlainText, foxMindReadingMinutes, isFoxMindMarkdown,
  markdownToFoxMindDocument, parseFoxMindDocument, foxMindDocumentSchemaV1,
} from '../src/core/domain/documents/foxmind-document.ts';
import { foxMindWritingIssues, writingCorrectionRequest } from '../src/core/domain/documents/writing-guide.ts';
import { spanishHyphenationPoints, spanishSyllables } from '../src/core/domain/documents/spanish-hyphenation.ts';

const sample = () => ({
  title: 'Dos maneras de dividirse: por qué la célula no siempre copia igual',
  dek: 'Una célula puede hacer copias exactas de sí misma o células nuevas y distintas.',
  objectives: ['Explicar para qué sirve cada tipo de división.', 'Comparar cuántas células resultan.'],
  sections: [{
    heading: 'Crecer y reparar necesita copias exactas',
    notes: [{ term: 'Cromosoma', text: 'Estructura que guarda el ADN.' }],
    blocks: [
      { type: 'paragraph', text: 'Cuando te cortás un dedo, la piel se cierra porque las células se dividen.' },
      { type: 'paragraph', text: 'Ese proceso se llama **mitosis**: una célula se divide en dos células idénticas.' },
      { type: 'key', text: 'La mitosis conserva: de 46 cromosomas salen dos células con 46.' },
      { type: 'definition', term: 'Meiosis', text: 'División que produce cuatro células con la mitad de cromosomas.' },
      { type: 'example', text: 'Dos hermanos se parecen, pero no son iguales.' },
      { type: 'warning', text: '«Meiosis» no significa «mitosis dos veces».' },
      { type: 'connection', text: 'En la Unidad 3 vas a usar la meiosis para explicar la herencia.' },
      { type: 'check', question: '¿Cuántas células resultan de una mitosis?', answer: 'Dos.' },
      { type: 'list', ordered: true, items: ['Profase', 'Metafase', 'Anafase', 'Telofase'] },
      { type: 'source', text: 'Pérez, A. «Unidad 2: La célula», págs. 14–17.' },
    ],
  }],
  checks: [{ question: '¿Por qué dos hermanos no son idénticos?', answer: 'Porque la meiosis reparte combinaciones distintas.' }],
  sources: ['Pérez, A. «Unidad 2: La célula». Apunte de cátedra.'],
});

test('a valid structure parses and survives the canonical Markdown round trip', () => {
  const parsed = parseFoxMindDocument(sample());
  assert.equal(parsed.ok, true);
  const markdown = foxMindDocumentToMarkdown(parsed.document);
  assert.equal(isFoxMindMarkdown(markdown), true);
  assert.match(markdown, /^> \*\*Idea clave\.\*\* La mitosis conserva/mu);
  assert.match(markdown, /^## Tu ruta$/mu);
  const back = markdownToFoxMindDocument(parsed.document.title, markdown);
  assert.deepEqual(back, parsed.document);
});

test('the parser rejects unknown blocks, Markdown syntax inside fields and missing sections', () => {
  const broken = sample();
  broken.sections[0].blocks.push({ type: 'html', text: '<b>x</b>' });
  broken.sections[0].blocks[0].text = '## Un título dentro de un párrafo';
  const result = parseFoxMindDocument(broken);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(error => /tipo de bloque desconocido/u.test(error)));
  assert.ok(result.errors.some(error => /sintaxis de Markdown/u.test(error)));
  assert.equal(parseFoxMindDocument({ ...sample(), sections: [] }).ok, false);
  assert.equal(parseFoxMindDocument('texto').ok, false);
});

test('legacy Markdown degrades to sections, paragraphs and lists without losing text', () => {
  const legacy = '# Fotosíntesis\n\nIntro sin sección.\n\n## La luz\nLa planta capta luz.\n\n- clorofila\n- agua\n\n### Detalle\n1. uno\n2. dos\n';
  const document = markdownToFoxMindDocument('Fotosíntesis', legacy);
  assert.equal(document.sections.length, 3);
  assert.equal(document.sections[0].heading, '');
  assert.deepEqual(document.sections[1].blocks.at(-1), { type: 'list', ordered: false, items: ['clorofila', 'agua'] });
  assert.equal(isFoxMindMarkdown(legacy), false);
  assert.match(foxMindPlainText(document), /La planta capta luz\./u);
});

test('the response schema is a closed JSON schema the providers accept', () => {
  assert.equal(foxMindDocumentSchemaV1.additionalProperties, false);
  assert.deepEqual(foxMindDocumentSchemaV1.required, ['title', 'dek', 'objectives', 'sections', 'checks', 'sources']);
  const blockTypes = foxMindDocumentSchemaV1.properties.sections.items.properties.blocks.items.anyOf.map(entry => entry.properties.type.enum[0]);
  assert.deepEqual(blockTypes.sort(), ['check', 'connection', 'definition', 'example', 'key', 'list', 'paragraph', 'source', 'warning']);
});

test('the response schema leaves size limits to the parser: Gemini rejects them as too many states', () => {
  const limits = [];
  (function walk(value, path) {
    if (!value || typeof value !== 'object') return;
    for (const [key, item] of Object.entries(value)) {
      if (['maxItems', 'maxLength'].includes(key) && typeof item === 'number') limits.push(`${path}.${key}`);
      walk(item, `${path}.${key}`);
    }
  })(foxMindDocumentSchemaV1, 'document');
  assert.deepEqual(limits, []);
  assert.match(foxMindDocumentSchemaV1.properties.sections.description, /12/u);
  const over = (change) => { const document = sample(); change(document); return parseFoxMindDocument(document).ok; };
  assert.equal(over(() => {}), true);
  assert.equal(over(document => { document.sections = Array(13).fill(document.sections[0]); }), false);
  assert.equal(over(document => { document.sections[0].blocks = Array(31).fill({ type: 'paragraph', text: 'Texto.' }); }), false);
  assert.equal(over(document => { document.sections[0].blocks = [{ type: 'list', ordered: false, items: Array(13).fill('Paso') }]; }), false);
  assert.equal(over(document => { document.sections[0].blocks = [{ type: 'paragraph', text: 'a'.repeat(2401) }]; }), false);
  assert.equal(over(document => { document.sections[0].notes = Array(5).fill({ term: 'Célula', text: 'Unidad.' }); }), false);
  assert.equal(over(document => { document.checks = Array(7).fill({ question: '¿Qué es?', answer: 'Una célula.' }); }), false);
  assert.equal(over(document => { document.sources = Array(13).fill('Libro'); }), false);
  assert.equal(over(document => { document.objectives = Array(6).fill('Explicar.'); }), false);
});

test('reading time counts words at a school pace', () => {
  const document = parseFoxMindDocument(sample()).document;
  assert.equal(foxMindReadingMinutes(document), 1);
  document.sections[0].blocks.push({ type: 'paragraph', text: Array(900).fill('palabra').join(' ') });
  assert.equal(foxMindReadingMinutes(document), 6);
});

test('the writing guide flags filler, label headings, emojis and stacked terms', () => {
  const clean = parseFoxMindDocument(sample()).document;
  assert.deepEqual(foxMindWritingIssues(clean), []);
  const noisy = structuredClone(clean);
  noisy.dek = '¡Claro! Acá tenés un resumen de la célula.';
  noisy.sections[0].heading = 'Introducción';
  noisy.sections[0].blocks[0].text = 'A continuación vamos a ver la mitosis 🧬. En conclusión, es importante.';
  noisy.sections[0].blocks[1].text = '**Mitosis** y **meiosis** son divisiones.';
  const codes = foxMindWritingIssues(noisy).map(issue => issue.code).sort();
  assert.deepEqual(codes, ['ANNOUNCEMENT', 'CLOSING', 'EMOJI', 'GREETING', 'LABEL_HEADING', 'TOO_MANY_TERMS']);
  assert.match(writingCorrectionRequest(foxMindWritingIssues(noisy)), /^Corregí la forma/u);
});

test('a single pair of rayas for an inciso is accepted; chained rayas are not', () => {
  const document = parseFoxMindDocument(sample()).document;
  document.sections[0].blocks[0].text = 'Ocurre en cuatro etapas —profase, metafase, anafase y telofase— que vas a recorrer.';
  assert.deepEqual(foxMindWritingIssues(document), []);
  document.sections[0].blocks[0].text = 'La célula —que es chica— se divide —rápido— y sigue —siempre— así.';
  assert.deepEqual(foxMindWritingIssues(document).map(issue => issue.code), ['CHAINED_DASHES']);
});

test('Spanish syllabification follows the orthographic rules used for line breaks', () => {
  const cases = {
    casa: 'ca-sa', instrumento: 'ins-tru-men-to', obstáculo: 'obs-tá-cu-lo', hombre: 'hom-bre',
    transporte: 'trans-por-te', perro: 'pe-rro', calle: 'ca-lle', ancho: 'an-cho', teatro: 'te-a-tro',
    país: 'pa-ís', ciudad: 'ciu-dad', deshacer: 'des-ha-cer', cromosomas: 'cro-mo-so-mas', meiosis: 'meio-sis',
    construir: 'cons-truir', atlas: 'at-las',
  };
  for (const [word, expected] of Object.entries(cases)) assert.equal(spanishSyllables(word).join('-'), expected, word);
  assert.deepEqual(spanishHyphenationPoints('casa'), []);
  assert.deepEqual(spanishHyphenationPoints('ADN'), []);
  assert.deepEqual(spanishHyphenationPoints('mitosis'), [2, 4]);
  assert.deepEqual(spanishHyphenationPoints('Biología'), [3, 5]);
});

import { XMLValidator } from 'fast-xml-parser';
import { createFoxMindDocx } from '../src/core/domain/documents/foxmind-docx.ts';

function storedZipEntries(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), entries = new Map();
  for (let at = 0; view.getUint32(at, true) === 0x04034b50;) {
    const size = view.getUint32(at + 18, true), nameLength = view.getUint16(at + 26, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 30, at + 30 + nameLength));
    entries.set(name, bytes.subarray(at + 30 + nameLength, at + 30 + nameLength + size));
    at += 30 + nameLength + size;
  }
  return entries;
}

test('the FoxMind Word package is well formed and carries the template', () => {
  const document = parseFoxMindDocument(sample()).document;
  const meta = { kindLabel: 'Guía teórica', serial: 'material 03', trail: ['Biología', 'Unidad 2', 'Mitosis y meiosis'], date: '2 de diciembre de 2026' };
  const entries = storedZipEntries(createFoxMindDocx(document, meta, { watermarkPng: new Uint8Array([137, 80, 78, 71]), watermarkSize: { width: 490, height: 550 } }));
  for (const [name, data] of entries) if (/\.(xml|rels)$/u.test(name)) assert.equal(XMLValidator.validate(new TextDecoder().decode(data)), true, name);
  const text = name => new TextDecoder().decode(entries.get(name));
  assert.match(text('word/settings.xml'), /<w:autoHyphenation\/>/u);
  assert.match(text('word/styles.xml'), /w:ascii="Literata"/u);
  assert.match(text('word/styles.xml'), /w:styleId="BodyIndent".*w:firstLine="400"/u);
  assert.match(text('word/document.xml'), /IDEA CLAVE/u);
  assert.match(text('word/document.xml'), /w:fill="D6EBF7"/u);
  assert.match(text('word/header1.xml'), /behindDoc="1"/u);
  assert.match(text('word/footer1.xml'), /Mitosis y meiosis/u);
  assert.ok(entries.has('word/media/foxmind-trazo.png'));
  const plain = storedZipEntries(createFoxMindDocx(document, meta));
  assert.equal(plain.has('word/media/foxmind-trazo.png'), false);
  assert.doesNotMatch(new TextDecoder().decode(plain.get('word/header1.xml')), /w:drawing/u);
});

import { readFileSync } from 'node:fs';
import { PDFDocument } from 'pdf-lib';
import { createFoxMindPdf } from '../apps/shared-ui/foxmind-pdf.ts';

const publicAsset = name => new Uint8Array(readFileSync(new URL(`../apps/web/public/foxmind/${name}`, import.meta.url)));
const pdfAssets = () => ({
  nunitoRegular: publicAsset('nunito-regular.woff'), nunitoHeavy: publicAsset('nunito-extrabold.woff'),
  literataRegular: publicAsset('literata-regular.woff'), literataSemibold: publicAsset('literata-semibold.woff'),
  literataItalic: publicAsset('literata-italic.woff'), watermarkPng: publicAsset('foxmind-trazo-marca.png'),
});

test('the FoxMind PDF composes every block, paginates long material and numbers its pages', async () => {
  const document = parseFoxMindDocument(sample()).document;
  for (let index = 0; index < 6; index++) document.sections.push({ heading: `Sección extensa ${index + 2} con varias ideas`, notes: [], blocks: [
    { type: 'paragraph', text: Array(60).fill('La membrana plasmática regula el intercambio de sustancias con el medio.').join(' ') },
    { type: 'warning', text: Array(30).fill('Un error frecuente es confundir difusión con transporte activo.').join(' ') },
  ] });
  const bytes = await createFoxMindPdf(document, { kindLabel: 'Guía teórica', trail: ['Biología', 'Unidad 2', 'Mitosis y meiosis'], date: '2 de diciembre de 2026' }, pdfAssets());
  const loaded = await PDFDocument.load(bytes);
  assert.ok(loaded.getPageCount() >= 6);
  assert.equal(loaded.getTitle(), document.title);
  assert.equal(loaded.getAuthor(), 'FoxMind');
  const fonts = loaded.context.enumerateIndirectObjects().map(([, object]) => object.get?.(loaded.context.obj('BaseFont'))?.toString()).filter(Boolean);
  assert.ok(fonts.some(name => /Literata/u.test(name)), fonts.join());
  assert.ok(fonts.some(name => /Nunito/u.test(name)), fonts.join());
});

test('text outside the embedded glyph sets is substituted instead of failing', async () => {
  const document = parseFoxMindDocument(sample()).document;
  document.sections[0].blocks[0].text = 'Flechas → y símbolos 𝛑 ∑ conviven con el texto.';
  const bytes = await createFoxMindPdf(document, { kindLabel: 'Apunte', trail: [] }, pdfAssets());
  assert.equal((await PDFDocument.load(bytes)).getPageCount() >= 1, true);
});

import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';

test('the shared reader switches to the FoxMind sheet only for canonical documents', () => {
  const { DocumentReader } = componentWithPorts('apps/shared-ui/document-reader.tsx', {});
  const document = parseFoxMindDocument(sample()).document;
  const html = renderToStaticMarkup(createElement(DocumentReader, { title: document.title, markdown: foxMindDocumentToMarkdown(document), meta: { kindLabel: 'Guía teórica', trail: ['Biología', 'Unidad 2'] } }));
  const text = html.replace(/<[^>]*>/gu, '');
  for (const label of ['Idea clave', 'Definición · Meiosis', 'Ejemplo', 'Ojo con esto', 'Conexión', 'Para comprobar', 'Fuente', 'Tu ruta', 'Guía teórica', 'Biología'])
    assert.ok(text.includes(label), label);
  assert.match(html, /<dfn>mitosis<\/dfn>/u);
  assert.match(html, /<details><summary>Ver respuesta<\/summary>/u);
  assert.doesNotMatch(html, /\*\*|&gt; /u);
  const legacy = renderToStaticMarkup(createElement(DocumentReader, { title: 'Viejo', markdown: '## La luz\nLa planta capta luz.' }));
  assert.doesNotMatch(legacy, /Tu ruta|FoxMind/u);
  assert.match(legacy, /La planta capta luz/u);
});
