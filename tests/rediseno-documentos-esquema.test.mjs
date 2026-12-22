import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PDFDocument } from 'pdf-lib';
import { createFoxMindPdf } from '../apps/shared-ui/foxmind-pdf.ts';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { diagramSamples } from './helpers/diagram-samples.mjs';

// Corte 10, TASK-005, parte 10e (REQ-005): el PDF de un esquema en la hoja FoxMind, con la figura numerada y el texto.

const asset = name => new Uint8Array(readFileSync(new URL(`../apps/web/public/foxmind/${name}`, import.meta.url)));
const assets = () => ({
  nunitoRegular: asset('nunito-regular.woff'), nunitoHeavy: asset('nunito-extrabold.woff'),
  literataRegular: asset('literata-regular.woff'), literataSemibold: asset('literata-semibold.woff'),
  literataItalic: asset('literata-italic.woff'), watermarkPng: asset('foxmind-trazo-marca.png'),
});
const png = asset('foxmind-trazo-marca.png');
const compose = async document => {
  const trace = [];
  const bytes = await createFoxMindPdf(document, { kindLabel: 'Esquema', trail: [] }, assets(), trace);
  return { pdf: await PDFDocument.load(bytes), trace };
};

test('la hoja del esquema abre con la figura numerada y sigue con el texto del esquema', async () => {
  const { diagramSheet } = loadTsModule('apps/shared-ui/diagram-sheet.ts');
  const diagram = diagramSamples.CYCLE;
  const sheet = diagramSheet(diagram, png);
  const [first] = sheet.sections;
  assert.equal(first.heading, '');
  assert.deepEqual({ ...first.blocks[0], png: undefined }, { type: 'figure', png: undefined, caption: `**Figura 1.** ${diagram.title}` });
  assert.equal(first.blocks[1].type, 'paragraph', 'debajo de la figura, el tipo y la descripción');
  assert.ok(sheet.sections.some(section => section.heading === 'Qué dice cada parte'));
  assert.deepEqual(sheet.facts, [['Tipo', 'Ciclo'], ['Elementos', String(diagram.nodes.length)]]);
  const { trace } = await compose(sheet);
  const figura = trace.find(entry => entry.text === 'Figura');
  const pasos = trace.find(entry => /^Qué/u.test(entry.text) && entry.page + entry.y / 1000 > figura.page + figura.y / 1000);
  assert.equal(figura.page, 1);
  assert.ok(pasos.page > figura.page || pasos.y > figura.y, 'el texto va después de la figura');
  assert.ok(figura.y > 300, 'la leyenda va debajo de la imagen');
});

test('una figura no se parte: si no entra en lo que queda de la hoja, pasa entera a la siguiente', async () => {
  const largo = Array(40).fill('Texto de relleno para ocupar la hoja antes de la figura.').join(' ');
  const sheet = { title: 'Al final', dek: '', objectives: [], checks: [], sources: [], facts: [],
    sections: [{ heading: 'Antes', notes: [], blocks: [{ type: 'paragraph', text: largo }, { type: 'figure', png, caption: '**Figura 1.** El trazo' }] }] };
  const { pdf, trace } = await compose(sheet);
  assert.equal(pdf.getPageCount(), 2);
  assert.equal(trace.find(entry => entry.text === 'Figura').page, 2);
});

test('el lector de esquemas ofrece «Ver el PDF» con la hoja, sin la plantilla anterior', () => {
  const exporter = readFileSync(new URL('../apps/shared-ui/diagram-export.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(exporter, /createPrivateDocumentPdf|downloadDiagramPdf/u);
  assert.match(exporter, /createFoxMindPdfBytes\(diagramSheet\(diagram, png\)/u);
  const reader = readFileSync(new URL('../apps/shared-ui/typed-diagram-export.tsx', import.meta.url), 'utf8');
  assert.match(reader, /<VistaPreviaPdf titulo=\{diagram\.title\}/u);
});
