import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PDFDocument } from 'pdf-lib';
import { createFoxMindPdf } from '../apps/shared-ui/foxmind-pdf.ts';
import { loadTsModule } from './helpers/load-ts-module.mjs';

// Corte 10, TASK-003, parte 10c (REQ-003, DO-8): el plan de clase y la rúbrica en la hoja FoxMind.

const sheets = () => loadTsModule('apps/web/src/features/foxy/resources/teacher-planning-sheet.ts');
const asset = name => new Uint8Array(readFileSync(new URL(`../apps/web/public/foxmind/${name}`, import.meta.url)));
const assets = () => ({
  nunitoRegular: asset('nunito-regular.woff'), nunitoHeavy: asset('nunito-extrabold.woff'),
  literataRegular: asset('literata-regular.woff'), literataSemibold: asset('literata-semibold.woff'),
  literataItalic: asset('literata-italic.woff'), watermarkPng: asset('foxmind-trazo-marca.png'),
});
const compose = async (document, kindLabel) => {
  const trace = [];
  const bytes = await createFoxMindPdf(document, { kindLabel, trail: [] }, assets(), trace);
  return { pages: (await PDFDocument.load(bytes)).getPageCount(), trace };
};
const has = (trace, text) => trace.some(entry => entry.text === text);

const rubrica = [
  'Para evaluar la exposición oral.',
  '## Claridad', '- Logrado: Explica con sus palabras.', '- En proceso: Explica con ayuda.', '- Inicial: Repite el texto.',
  '## Uso de fuentes', '- Logrado: Cita dos fuentes.', '- En proceso: Cita una fuente.', '- Inicial: No cita.',
].join('\n');

test('la rúbrica con los mismos niveles se dibuja como tabla: una fila por criterio y una columna por nivel', async () => {
  const sheet = sheets().teacherRubricSheet('Rúbrica de exposición', rubrica);
  const tabla = sheet.sections.at(-1);
  assert.equal(tabla.heading, 'Criterios y niveles');
  assert.deepEqual(tabla.blocks[0].columns, ['Criterio', 'Logrado', 'En proceso', 'Inicial']);
  assert.deepEqual(tabla.blocks[0].rows[1], ['Uso de fuentes', 'Cita dos fuentes.', 'Cita una fuente.', 'No cita.']);
  assert.deepEqual(sheet.facts, [['Criterios', '2'], ['Niveles', '3']]);
  assert.equal(sheet.sections[0].blocks[0].text, 'Para evaluar la exposición oral.');
  const { pages, trace } = await compose(sheet, 'Rúbrica');
  assert.equal(pages, 1);
  for (const word of ['Criterio', 'Logrado', 'Inicial', 'Claridad', 'Repite', 'CRITERIOS', '2']) assert.ok(has(trace, word), word);
  assert.ok(!has(trace, 'LECTURA'), 'la fila de datos cuenta criterios y niveles en lugar de minutos de lectura');
});

test('con niveles distintos por criterio, una fila por nivel; una rúbrica que no se lee como tabla conserva la plantilla anterior', () => {
  const distinta = rubrica.replace('- Inicial: No cita.', '- Sin fuentes: No cita.');
  const sheet = sheets().teacherRubricSheet('Rúbrica', distinta);
  const tabla = sheet.sections.at(-1).blocks[0];
  assert.deepEqual(tabla.columns, ['Criterio', 'Nivel', 'Descripción']);
  assert.deepEqual(tabla.rows.slice(3), [['Uso de fuentes', 'Logrado', 'Cita dos fuentes.'], ['', 'En proceso', 'Cita una fuente.'], ['', 'Sin fuentes', 'No cita.']]);
  assert.equal(sheets().teacherRubricSheet('Rúbrica', 'Un texto sin criterios.'), undefined);
  assert.equal(sheets().teacherPlanningSheet(undefined, 'Apunte', '## Tema\nTexto'), undefined, 'los demás recursos no cambian (DO-9)');
});

test('el plan lleva sus momentos con los minutos junto al título y la tabla de tiempos con el total', async () => {
  const plan = [
    'Clase sobre fracciones equivalentes.',
    '## Objetivo', 'Reconocer fracciones equivalentes.',
    '## Inicio · 10 minutos', 'Pregunta disparadora:', '- ¿Es lo mismo 1/2 que 2/4?', '- ¿Cómo lo mostramos?',
    '## Desarrollo (25 min)', 'Trabajo en parejas con tiras de papel.',
    '## Cierre · 5 minutos', '1. Puesta en común', '2. Registro en la carpeta',
  ].join('\n');
  const sheet = sheets().teacherPlanningSheet('PLAN', 'Fracciones equivalentes', plan);
  assert.deepEqual(sheet.sections.map(section => [section.heading, section.aside]),
    [['', undefined], ['Momentos y tiempos', undefined], ['Objetivo', undefined], ['Inicio', '10 minutos'], ['Desarrollo', '25 min'], ['Cierre', '5 minutos']]);
  assert.deepEqual(sheet.sections[1].blocks[0].rows, [['Inicio', '10 min'], ['Desarrollo', '25 min'], ['Cierre', '5 min'], ['**Total**', '**40 min**']]);
  assert.deepEqual(sheet.sections[3].blocks, [{ type: 'paragraph', text: 'Pregunta disparadora:' }, { type: 'list', ordered: false, items: ['¿Es lo mismo 1/2 que 2/4?', '¿Cómo lo mostramos?'] }]);
  assert.deepEqual(sheet.sections[5].blocks, [{ type: 'list', ordered: true, items: ['Puesta en común', 'Registro en la carpeta'] }]);
  assert.deepEqual(sheet.facts, [['Duración', '40 min'], ['Momentos', '3']]);
  const { trace } = await compose(sheet, 'Plan de clase');
  const minutos = trace.find(entry => entry.text === '25');
  const titulo = trace.find(entry => entry.text === 'Desarrollo' && entry.x > 80);
  assert.ok(minutos && titulo);
  for (const word of ['Momento', 'Minutos', 'Total', 'DURACIÓN', '40']) assert.ok(has(trace, word), word);
  // La introducción no tiene título y no toma número: «Momentos y tiempos» es la sección 1.
  const numeros = trace.filter(entry => entry.x === 62 && /^\d$/u.test(entry.text)).map(entry => entry.text);
  assert.deepEqual(numeros, ['1', '2', '3', '4', '5']);
});

test('una tabla larga repite la cabecera en cada hoja y no parte las filas', async () => {
  const largo = 'palabra de relleno para alargar la celda hasta varias líneas';
  const criterios = Array.from({ length: 18 }, (_, n) => [`## Criterio${n}`,
    `- Logrado: zeta${n} ${largo} ${largo}.`, `- En proceso: zeta${n} ${largo}.`, `- Inicial: zeta${n} ${largo}.`].join('\n'));
  const sheet = sheets().teacherRubricSheet('Rúbrica larga', criterios.join('\n'));
  const { pages, trace } = await compose(sheet, 'Rúbrica');
  assert.ok(pages >= 2);
  const conTabla = [...new Set(trace.filter(entry => /^zeta\d+$/u.test(entry.text)).map(entry => entry.page))];
  for (const page of conTabla) assert.ok(trace.some(entry => entry.page === page && entry.text === 'Criterio'), `cabecera en la hoja ${page}`);
  for (let n = 0; n < 18; n++) {
    const hojas = new Set(trace.filter(entry => entry.text === `zeta${n}` || entry.text === `Criterio${n}`).map(entry => entry.page));
    assert.equal(hojas.size, 1, `la fila ${n} queda entera en una hoja`);
  }
});

test('Foxy pasa la hoja a las descargas y el PDF la usa en lugar de la plantilla anterior', () => {
  const workspace = readFileSync(new URL('../apps/web/src/application/workflows/foxy-workspace/FoxyResourceWorkspace.tsx', import.meta.url), 'utf8');
  assert.match(workspace, /sheet=\{teacherPlanningSheet\(purpose, resource\.resource\.title,/u);
  const downloads = readFileSync(new URL('../apps/shared-ui/document-downloads.tsx', import.meta.url), 'utf8');
  assert.match(downloads, /createFoxMindPdfBytes\(sheet \?\? document, header\)/u);
});
