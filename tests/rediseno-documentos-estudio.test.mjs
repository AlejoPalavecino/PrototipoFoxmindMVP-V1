import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PDFDocument } from 'pdf-lib';
import { createFoxMindPdf } from '../apps/shared-ui/foxmind-pdf.ts';
import { loadTsModule } from './helpers/load-ts-module.mjs';

// Corte 10, TASK-004, parte 10d (REQ-004, DO-8): el plan de repaso y la práctica de Mi estudio en la hoja, sólo PDF.

const sheets = () => loadTsModule('apps/web/src/features/study/model/study-sheets.ts');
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
const topics = [{ id: 't1', title: 'Luz' }, { id: 't2', title: 'Sombra' }];

test('el plan de repaso: una fila por sesión con casilla, cuándo, temas, actividad y minutos', async () => {
  const exam = { id: 'e1', title: 'Repaso de óptica', examAt: '2026-12-18T12:00:00.000Z', timeZone: 'America/Argentina/Buenos_Aires', guidance: 'Poco y seguido.\nDescansá.',
    sessions: [
      { id: 's1', topicId: 't1', topicIds: ['t1'], title: 'Sesión 1', startAt: '2026-12-14T21:00:00.000Z', endAt: '2026-12-14T21:25:00.000Z', minutes: 25, reminderMinutes: null },
      { id: 's2', topicId: 't2', topicIds: ['t1', 't2'], title: 'Sesión 2', startAt: '2026-12-15T21:00:00.000Z', endAt: '2026-12-15T21:30:00.000Z', minutes: 30, reminderMinutes: null, activity: 'Explicar en voz alta' },
    ] };
  const sheet = sheets().studyReviewSheet(exam, exam.sessions, topics, new Map([['s1', 'Releer el apunte']]));
  const table = sheet.sections[0].blocks[0];
  assert.equal(table.check, true, 'cada sesión lleva su casilla');
  assert.deepEqual(table.columns, ['Sesión', 'Cuándo', 'Temas y actividad', 'Min']);
  assert.deepEqual(table.rows[0], ['Sesión 1', 'lunes, 14 de diciembre, 18:00–18:25', 'Luz. Releer el apunte', '25']);
  assert.deepEqual(table.rows[1].slice(2), ['Luz · Sombra. Explicar en voz alta', '30']);
  assert.equal(sheet.dek, 'Evaluación: viernes, 18 de diciembre.');
  assert.deepEqual(sheet.facts, [['Sesiones', '2'], ['En total', '55 min']]);
  assert.equal(sheet.sections[1].blocks[0].text, 'Poco y seguido. Descansá.');
  const { trace } = await compose(sheet, 'Plan de repaso');
  for (const word of ['Sesión', 'Cuándo', 'Releer', 'SESIONES', '55 min']) assert.ok(trace.some(entry => entry.text === word), word);
});

const practice = {
  id: 'p1', kind: 'QUIZ', status: 'IN_PROGRESS', title: 'Luz y sombra',
  questions: [
    { id: 'q1', topicId: 't1', type: 'SINGLE', prompt: '¿Qué es la luz?', options: [{ id: 'a', text: 'Onda' }, { id: 'b', text: 'Sólido' }], correctOptionIds: ['a'], explanation: 'Es una onda.' },
    { id: 'q2', topicId: 't1', type: 'MULTIPLE', prompt: 'Elegí dos', options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }, { id: 'c', text: 'C' }] },
    { id: 'q3', topicId: 't2', type: 'TRUE_FALSE', prompt: 'La sombra es luz', options: [{ id: 'true', text: 'Verdadero' }, { id: 'false', text: 'Falso' }], correctOptionIds: ['false'] },
    { id: 'q4', topicId: 't2', type: 'DEVELOPMENT', length: 'SHORT', prompt: 'Explicá la sombra', criteria: ['Objeto opaco', 'Fuente de luz'] },
    { id: 'q5', topicId: 't2', type: 'DEVELOPMENT', length: 'LONG', prompt: 'Relacioná luz y sombra' },
  ],
};

test('la práctica: casillas para elegir, renglones para desarrollar y las respuestas conocidas en una hoja aparte', async () => {
  const sheet = sheets().studyPracticeSheet(practice, topics);
  const [preguntas, respuestas] = sheet.sections;
  assert.deepEqual(preguntas.blocks.map(block => block.type), ['paragraph', 'choices', 'paragraph', 'choices', 'paragraph', 'choices', 'paragraph', 'lines', 'paragraph', 'lines']);
  assert.deepEqual(preguntas.blocks[1].items, ['A) Onda', 'B) Sólido']);
  assert.match(preguntas.blocks[2].text, /Marcá todas las que correspondan/u);
  assert.deepEqual(preguntas.blocks[5].items, ['Verdadero', 'Falso']);
  assert.deepEqual([preguntas.blocks[7].count, preguntas.blocks[9].count], [4, 10], 'más renglones para la respuesta larga');
  assert.equal(respuestas.breakBefore, true);
  assert.deepEqual(respuestas.blocks[0].items, ['**1.** A) Onda. Es una onda.', '**3.** Falso', '**4.** Para revisar: Objeto opaco; Fuente de luz.'],
    'sin la respuesta de la 2 ni de la 5, que todavía no se conocen');
  assert.equal(sheet.dek, 'Temas: Luz, Sombra.');
  const { pages, trace } = await compose(sheet, 'Práctica');
  const respuestasEn = trace.find(entry => entry.text === 'Respuestas').page;
  assert.ok(trace.filter(entry => entry.text === 'Explicá').every(entry => entry.page < respuestasEn), 'las respuestas empiezan en una hoja nueva');
  assert.equal(respuestasEn, pages);
});

test('sin respuestas conocidas no hay hoja de respuestas', () => {
  const sheet = sheets().studyPracticeSheet({ ...practice, questions: [practice.questions[1], practice.questions[4]] });
  assert.equal(sheet.sections.length, 1);
  assert.deepEqual(sheet.facts, [['Preguntas', '2'], ['Respuestas', 'Al corregir en FoxMind']]);
});

test('Mi estudio ofrece «Ver el PDF» en el plan de repaso y en la práctica, sin Word', () => {
  const planner = readFileSync(new URL('../apps/web/src/features/study/practice/exam-planning/StudyExamPlanner.tsx', import.meta.url), 'utf8');
  assert.match(planner, /<SheetPdfButton [^\n]*kind="Plan de repaso"[^>]* sheet=\{\(\) => studyReviewSheet\(exam, sessions, allTopics, activities\)\}/u);
  const view = readFileSync(new URL('../apps/web/src/features/study/practice/presentation/StudyPracticeView.tsx', import.meta.url), 'utf8');
  assert.match(view, /sheet=\{\(\) => studyPracticeSheet\(practice, topics\)\}/u);
  const downloads = readFileSync(new URL('../apps/shared-ui/document-downloads.tsx', import.meta.url), 'utf8');
  const button = downloads.slice(downloads.indexOf('export function SheetPdfButton'));
  assert.doesNotMatch(button, /Word/u);
  assert.match(button, /<VistaPreviaPdf/u);
});
