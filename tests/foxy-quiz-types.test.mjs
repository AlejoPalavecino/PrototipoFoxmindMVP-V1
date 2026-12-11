import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { randomUUID } from 'node:crypto';
import {
  encodeFoxyQuiz, foxyQuizActivityQuestions, foxyQuizBrief, foxyQuizComposition, foxyQuizFormat, foxyQuizGradingCriteria,
  foxyQuizRequest, parseFoxyQuiz, readFoxyQuiz, arrangeFoxyQuizOptions,
} from '../src/core/domain/foxy/foxy-quiz.ts';
import { prepareFoxyActivity } from '../apps/api/src/modules/foxy/resources/infrastructure/activity-handoff.ts';
import { authoringQuestion } from '../apps/api/src/modules/activities/domain/activity-policy.ts';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const option = (text, correct) => ({ text, correct, feedback: `Devolución de ${text}.` });
const single = { prompt: '¿Qué fase sigue a la metafase?', options: [option('Anafase', true), option('Profase', false)] };
const multiple = { type: 'MULTIPLE', prompt: '¿Qué ocurre en la mitosis?', options: [option('Se separan cromátidas', true), option('Se alinean cromosomas', true), option('Se reduce el número de cromosomas', false)] };
const development = { type: 'DEVELOPMENT', prompt: 'Explicá por qué la anafase asegura copias iguales.', options: [],
  criteria: ['Nombra la separación de cromátidas hermanas.', 'Relaciona la separación con la información genética.'] };
const quiz = { objective: 'Reconocer y explicar las fases.', instructions: 'Respondé cada consigna.', questions: [single, multiple, development] };

test('F3: el pedido lleva el formato y los quizzes guardados antes de F3 se leen igual', () => {
  for (const format of ['CHOICE', 'TRUE_FALSE', 'MIXED', 'MULTIPLE', 'DEVELOPMENT']) {
    const message = foxyQuizRequest(3, 'Mitosis', format);
    assert.equal(foxyQuizFormat(message), format);
    assert.equal(foxyQuizBrief(message), 'Mitosis');
  }
  assert.equal(foxyQuizRequest(2, 'Mitosis'), 'Prepará un quiz interactivo de 2 preguntas.\nMitosis');
  const old = { objective: 'Objetivo', instructions: 'Consignas', questions: [single] };
  assert.deepEqual(readFoxyQuiz(encodeFoxyQuiz(old)), old);
  assert.deepEqual(readFoxyQuiz(encodeFoxyQuiz(quiz)), quiz);
});

test('F3: selección múltiple pide dos correctas o más y alguna incorrecta; desarrollo pide criterios sin opciones', () => {
  const bad = question => () => parseFoxyQuiz({ ...quiz, questions: [question] });
  assert.throws(bad({ ...multiple, options: [option('A', true), option('B', false), option('C', false)] }));
  assert.throws(bad({ ...multiple, options: multiple.options.map(item => ({ ...item, correct: true })) }));
  assert.throws(bad({ ...multiple, options: multiple.options.slice(0, 2) }));
  assert.throws(bad({ ...development, criteria: [] }));
  assert.throws(bad({ ...development, criteria: Array.from({ length: 6 }, (_, index) => `Criterio ${index}`) }));
  assert.throws(bad({ ...development, options: [option('A', true)] }));
  assert.throws(bad({ ...development, criteria: ['Igual', 'igual'] }));
  assert.throws(bad({ ...single, type: 'SINGLE' }));
  // Con el formato pedido, todas las preguntas tienen que ser de ese tipo.
  assert.throws(() => parseFoxyQuiz(quiz, 3, 'MULTIPLE'));
  assert.throws(() => parseFoxyQuiz({ ...quiz, questions: [multiple] }, 1, 'CHOICE'));
  assert.deepEqual(parseFoxyQuiz({ ...quiz, questions: [development] }, 1, 'DEVELOPMENT').questions, [development]);
  // Las preguntas de desarrollo no tienen opciones que mezclar.
  assert.deepEqual(arrangeFoxyQuizOptions(quiz).questions[2], development);
});

test('F3: el borrador de actividad usa los tipos del editor y guarda los criterios para la corrección asistida', () => {
  const questions = foxyQuizActivityQuestions(quiz);
  assert.deepEqual(questions.map(question => [question.type, question.scoringRule, question.options.length]),
    [['SINGLE_CHOICE', 'EXACT', 2], ['MULTIPLE_CHOICE', 'PARTIAL', 3], ['DEVELOPMENT', null, 0]]);
  // Cada pregunta pasa la validación del editor de actividades.
  for (const question of questions) assert.deepEqual(authoringQuestion(question), question);
  assert.equal(foxyQuizGradingCriteria(quiz),
    'Pregunta 3:\n- Nombra la separación de cromátidas hermanas.\n- Relaciona la separación con la información genética.');
  assert.equal(foxyQuizGradingCriteria({ ...quiz, questions: [single] }), '');
  assert.equal(foxyQuizComposition(quiz), '1 pregunta de opción única, 1 de selección múltiple y 1 de desarrollo');
  assert.equal(foxyQuizComposition({ ...quiz, questions: [single, single] }), '2 preguntas de opción única');
  const long = { ...development, criteria: Array.from({ length: 5 }, (_, index) => `${index} ${'x'.repeat(290)}`) };
  assert.throws(() => parseFoxyQuiz({ ...quiz, questions: Array.from({ length: 4 }, (_, index) => ({ ...long, prompt: `Consigna ${index}` })) }));
});

test('F3: el traspaso crea un borrador privado con los tres tipos y los criterios', async () => {
  const requests = [];
  const tx = { query: async (sql, ...args) => {
    if (sql.startsWith('SELECT revision')) return [{ revision: 4n, archived_at: null }];
    if (sql.startsWith('SELECT input_hash')) return [];
    if (sql.startsWith('UPDATE classrooms')) return [{ revision: 5n }];
    if (sql.startsWith('INSERT INTO foxy_resource_requests')) return [];
    throw new Error(sql);
  } };
  const payload = { activityKind: 'QUESTIONNAIRE', title: 'Mitosis', objective: quiz.objective, instructions: quiz.instructions, teacherComment: '',
    unitId: randomUUID(), topicIds: [randomUUID()], evaluationRubric: [] };
  const input = { requestId: randomUUID(), resourceRevision: '2', classroomRevision: '4', classroomId: randomUUID(), payload };
  const resources = { get: async () => ({ id: randomUUID(), title: 'Mitosis', revision: '2', markdown: encodeFoxyQuiz(quiz) }) };
  await prepareFoxyActivity(tx, { id: randomUUID(), now: new Date('2026-12-03T00:00:00Z') }, randomUUID(), input, resources,
    async (_tx, args) => { requests.push(args); return randomUUID(); });
  assert.equal(requests[0].type, 'QUESTIONNAIRE');
  assert.deepEqual(requests[0].payload.questions.map(question => question.type), ['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'DEVELOPMENT']);
  assert.equal(requests[0].payload.aiGradingRubric, foxyQuizGradingCriteria(quiz));
});

test('F3: la revisión muestra el tipo y los criterios; la vista estudiante usa casillas o un campo de texto', () => {
  const { FoxyQuizPreview } = loadTsModule('apps/web/src/application/workflows/foxy-workspace/foxy-quiz-preview.tsx');
  const check = renderToStaticMarkup(createElement(FoxyQuizPreview, { question: multiple }));
  assert.match(check, /Marcá todas las opciones correctas/);
  assert.equal(check.match(/type="checkbox"/g).length, 3);
  assert.equal(renderToStaticMarkup(createElement(FoxyQuizPreview, { question: single })).match(/type="radio"/g).length, 2);
  const open = renderToStaticMarkup(createElement(FoxyQuizPreview, { question: development }));
  assert.match(open, /<textarea/);
  assert.doesNotMatch(open, /Nombra la separación/);
  const { FoxyQuizReview } = loadTsModule('apps/web/src/application/workflows/foxy-workspace/FoxyQuizReview.tsx');
  const review = renderToStaticMarkup(createElement(FoxyQuizReview, { quiz: { ...quiz, questions: [development] }, disabled: false, onEditPrompt: async () => true }));
  assert.match(review, /Desarrollo con criterios/);
  assert.match(review, /Criterios de corrección.*Nombra la separación de cromátidas hermanas/s);
  assert.match(review, /Los estudiantes no los ven/);
  // Corte 9, 9c.2: la ventana «Crear un quiz» ofrece los cinco formatos.
  const { foxyVentanas } = loadTsModule('apps/web/src/features/foxy/tools/foxy-ventanas.ts');
  const formato = foxyVentanas.QUIZ.etapas[0].campos.find(campo => campo.k === 'formato');
  const dialog = formato.opciones.map(opcion => `${opcion.label} ${opcion.desc ?? ''}`).join(' · ');
  for (const label of ['Opción única', 'Selección múltiple', 'Verdadero o falso', 'Desarrollo Con criterios', 'Mixto']) assert.match(dialog, new RegExp(label));
});
