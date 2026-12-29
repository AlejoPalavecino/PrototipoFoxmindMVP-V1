import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants } from './agenda-ui-helpers.test.mjs';

const report = () => loadTsModule('apps/web/src/features/study/practice/presentation/study-practice-report.ts');
const documents = () => loadTsModule('src/core/domain/documents/foxmind-document.ts');
const ref = { id: 'm1', version: 'v1' };
const evaluation = (questionId, level, errorType, extra = {}) => ({ questionId, level, errorType, strengths: 'Ubicaste la idea.',
  missing: 'Faltó la condición.', nextTime: 'Empezá por la condición.', sourceRef: ref, sourceQuote: 'La luz se refracta.', ...extra });
const option = (id, text) => ({ id, text });

function practice() {
  return {
    id: 'p1', kind: 'QUIZ', status: 'FINALIZED', title: 'Luz y *sombra*', attemptNumber: 2,
    questions: [
      { id: 'q1', topicId: 't1', type: 'SINGLE', prompt: '¿Qué es la luz?', options: [option('a', 'Onda'), option('b', 'Sólido')], correctOptionIds: ['a'], explanation: 'Es una onda.' },
      { id: 'q2', topicId: 't1', type: 'SINGLE', prompt: '¿Qué se refleja?', options: [option('a', 'Luz'), option('b', 'Sonido')], correctOptionIds: ['a'], explanation: 'La luz.' },
      { id: 'q3', topicId: 't2', type: 'MULTIPLE', prompt: 'Elegí dos', options: [option('a', 'A'), option('b', 'B'), option('c', 'C')], correctOptionIds: ['a', 'b'] },
      { id: 'q4', topicId: 't2', type: 'TRUE_FALSE', prompt: 'La sombra es luz', options: [option('true', 'Verdadero'), option('false', 'Falso')], correctOptionIds: ['false'] },
      { id: 'q5', topicId: 't3', type: 'DEVELOPMENT', length: 'SHORT', prompt: 'Explicá la refracción', criteria: ['Cambio de medio'] },
      { id: 'q6', topicId: 't3', type: 'DEVELOPMENT', length: 'LONG', prompt: 'Relacioná sombra y luz', criteria: ['Opacidad'] },
      { id: 'q7', topicId: 'borrado', type: 'SINGLE', prompt: 'Huérfana', options: [option('a', 'A')], correctOptionIds: ['a'] },
    ],
    result: { questions: [
      { id: 'q1', topicId: 't1', score: 1 }, { id: 'q2', topicId: 't1', score: 0 }, { id: 'q3', topicId: 't2', score: 0.5 },
      { id: 'q4', topicId: 't2', score: 1 }, { id: 'q7', topicId: 'borrado', score: 1 },
    ] },
    feedback: { status: 'COMPLETE', markdown: '', evaluations: [
      evaluation('q5', 'PARTIAL', 'CONCEPT'), evaluation('q6', 'REVIEW', 'PROCEDURE'), evaluation('q4', 'ACHIEVED', null),
    ] },
    unsureQuestionIds: ['q4', 'q6'],
    answers: { q1: ['a'], q2: ['b'], q3: ['a'], q4: ['false'], q5: 'Se *dobla* la luz', q6: '' },
  };
}
const titles = { t1: 'Naturaleza de la luz', t2: 'Sombras', t3: 'Refracción' };

test('F1: el informe resume por tema, agrupa errores por tipo y separa los aciertos con duda', () => {
  const { buildPracticeReport, practiceTopicSummary } = report();
  const built = buildPracticeReport(practice(), titles);
  assert.deepEqual(built.counts, { ACHIEVED: 3, PARTIAL: 2, REVIEW: 2, PENDING: 0 });
  assert.deepEqual(built.topics.map(topic => [topic.title, practiceTopicSummary(topic)]), [
    ['Naturaleza de la luz', '1 de 2 logradas, 1 para revisar'],
    ['Sombras', '1 de 2 logradas, 1 parcial, 1 con duda'],
    ['Refracción', '0 de 2 logradas, 1 parcial, 1 para revisar, 1 con duda'],
    ['Otros temas', '1 de 1 lograda'],
  ]);
  assert.deepEqual(built.errors.map(error => [error.label, error.numbers]), [['Concepto', [5]], ['Procedimiento', [6]]]);
  assert.deepEqual(built.missed.map(item => item.number), [2, 3, 5, 6]);
  assert.deepEqual([built.unsureRight, built.unsureWrong], [[4], [6]]);
  assert.deepEqual(built.missedTopicIds, ['t1', 't2', 't3'], 'el desarrollo flojo también cuenta para practicar lo fallado');
  const pending = buildPracticeReport({ ...practice(), feedback: { status: 'FAILED' } }, titles);
  assert.equal(pending.counts.PENDING, 2, 'sin devolución, el desarrollo no se da por logrado ni por fallado');
});

test('F1: el documento del informe usa el formato FoxMind y no altera el énfasis con texto del estudiante', () => {
  const { buildPracticeReport, practiceReportDocument, practiceReportMarkdown } = report();
  const { isFoxMindMarkdown, markdownToFoxMindDocument } = documents();
  const p = practice();
  const answerText = id => Array.isArray(p.answers[id]) ? p.answers[id].join(', ') : p.answers[id] ?? '';
  const built = buildPracticeReport(p, titles);
  const doc = practiceReportDocument(p, built, answerText);
  assert.equal(doc.title, 'Informe: Luz y ∗sombra∗');
  assert.match(doc.dek, /Intento 2.*sin nota académica/u);
  assert.deepEqual(doc.sections.map(section => section.heading), ['Cómo te fue en cada tema', 'Qué tipo de errores aparecieron',
    'Las preguntas para volver a mirar', 'Dónde marcaste «no estoy seguro»']);
  const markdown = practiceReportMarkdown(p, built, answerText);
  assert.ok(isFoxMindMarkdown(markdown), 'la descarga usa la plantilla FoxMind');
  assert.match(markdown, /Tu respuesta: Se ∗dobla∗ la luz\./u);
  assert.match(markdown, /Respuesta esperada: Luz\./u);
  assert.match(markdown, /Acertaste con duda en la pregunta 4\./u);
  assert.match(markdown, /Fallaste con duda en la pregunta 6\./u);
  assert.match(markdown, /Pregunta 6 \(Para revisar\)\. Relacioná sombra y luz/u);
  assert.doesNotMatch(markdown, /Pregunta 1 \(/u, 'lo logrado no se repite en las preguntas para mirar');
  const back = markdownToFoxMindDocument(doc.title, markdown);
  assert.deepEqual(back.sections.map(section => section.heading), doc.sections.map(section => section.heading));
});

test('F1: el informe en pantalla dice cómo salió cada pregunta, con su devolución, y descarga lo mismo', () => {
  const base = 'apps/web/src/features/study/practice/presentation/study-practice-informe.tsx';
  const { InformePractica, AccionesInforme } = loadTsModule(base), p = practice(), calls = [];
  const topics = Object.entries(titles).map(([id, title]) => ({ id, title }));
  const tree = AccionesInforme({ practice: p, topics, deshabilitado: false,
    onReviewTopic: id => calls.push(['topic', id]), onPracticeMissed: ids => calls.push(['missed', ids]), onPlanReview: ids => calls.push(['plan', ids]) });
  const buttons = descendants(tree, node => node.type?.name === 'Boton');
  assert.deepEqual(buttons.map(node => [node.props.children].flat().filter(part => typeof part === 'string').join('')), ['Practicar lo que falló', 'Repasar un tema', 'Organizar mi repaso']);
  buttons.forEach(node => node.props.onClick());
  assert.deepEqual(calls, [['missed', ['t1', 't2', 't3']], ['topic', 't1'], ['plan', ['t1', 't2', 't3']]], 'el tema que ya no está en la carpeta no se ofrece');
  const download = descendants(tree, node => node.type?.name === 'DocumentDownloads')[0];
  assert.equal(download.props.kind, 'Informe de práctica');
  assert.match(download.props.markdown, /## Cómo te fue en cada tema/u);
  const html = renderToStaticMarkup(createElement(InformePractica, { practice: p, practices: [p], topics })).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  assert.match(html, /3 de 7 Vas en camino\./u);
  assert.match(html, /Concepto: pregunta 5\./u);
  assert.match(html, /Para repasar \(4\) Todas \(7\)/u);
  assert.match(html, /Explicá la refracción Parcial Tipo de error: Concepto Respondiste: Se \*dobla\* la luz Lo que estuvo bien: Ubicaste la idea\. Lo que faltó: Faltó la condición\. «La luz se refracta\.» La próxima vez: Empezá por la condición\. Para que esté completa: Cambio de medio/u);
  assert.doesNotMatch(html, /Practicar lo que falló|\bnota\b/iu, 'los pasos van en el pie de la tarjeta y nunca hay nota');
});

test('F1: las acciones del informe abren la herramienta con los temas que siguen en la carpeta y la misma configuración', () => {
  const { studyPracticeNextSteps } = loadTsModule('apps/web/src/features/study/practice/study-practice-next-steps.ts');
  const calls = [];
  let open = true, choice = { difficulty: 'MEDIUM' };
  const steps = studyPracticeNextSteps({ known: [{ id: 't1' }, { id: 't2' }], settings: { difficulty: 'ADAPTIVE', correctionMode: 'END', questionTypes: ['TRUE_FALSE'] },
    close: () => open, select: ids => calls.push(['select', ids]), chooseTool: tool => calls.push(['tool', tool.kind]),
    choose: eleccion => { choice = eleccion; }, plan: ids => calls.push(['plan', ids]) });
  steps.onReviewTopic('t2');
  steps.onPracticeMissed(['t1', 'borrado']);
  steps.onPlanReview(['borrado', 't2']);
  assert.deepEqual(calls, [['select', ['t2']], ['tool', 'EXPLANATION'], ['select', ['t1']], ['tool', 'QUIZ'], ['plan', ['t2']]]);
  assert.deepEqual(choice, { difficulty: 'ADAPTIVE', correctionMode: 'END', questionTypes: ['TRUE_FALSE'] });
  open = false;
  calls.length = 0;
  steps.onReviewTopic('t1');
  steps.onPracticeMissed(['t1']);
  steps.onPlanReview(['t1']);
  assert.deepEqual(calls, [], 'si la práctica no se puede cerrar, no abre nada');
});
