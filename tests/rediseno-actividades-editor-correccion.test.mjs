// Corte 7 · parte 7a.3a: «Cómo se corrige» y el atajo de verdadero o falso en el editor (AT-12, AT-2).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { authoringQuestion } from '../apps/api/src/modules/activities/domain/activity-policy.ts';

const { activityReviewProblem, buildActivityDraftPayload, draftRubric, trueFalseQuestion } =
  loadTsModule('apps/web/src/features/activity-authoring/drafting/draft-rules.ts');
const { createAuthoringPersistence } = loadTsModule('apps/web/src/features/activity-authoring/publication/authoring-persistence.ts');
const { createActivityAuthoringApi } = loadTsModule('apps/web/src/features/activity-authoring/api.ts');
const { localActivityDraft } = loadTsModule('apps/web/src/features/activity-authoring/drafting/local-activity-draft.ts');

const rubric = [{ name: 'Evidencia', description: 'Usa ejemplos', weight: 100 }];
const base = {
  title: 'Actividad', objective: 'Explicar', teacherComment: '', scope: { unitIds: [], topicIds: ['t1'] }, instructions: 'Respondé.',
  type: 'ASSIGNMENT', attachmentRequired: true, aiGradingRubric: '', evaluationRubric: rubric, gradingMode: 'RUBRIC',
  files: [], materialIds: [], allowLate: false, questions: [],
};

test('la rúbrica se exige sólo cuando se corrige con rúbrica', () => {
  assert.equal(activityReviewProblem(base), null);
  assert.equal(activityReviewProblem({ ...base, evaluationRubric: [] }).tab, 'rubric');
  assert.equal(activityReviewProblem({ ...base, evaluationRubric: [{ ...rubric[0], weight: 60 }] }).tab, 'rubric');
  for (const gradingMode of ['GRADE', 'UNGRADED']) {
    assert.equal(activityReviewProblem({ ...base, gradingMode, evaluationRubric: [] }), null, gradingMode);
    // Una rúbrica a medio armar no traba la actividad si no se corrige con ella.
    assert.equal(activityReviewProblem({ ...base, gradingMode, evaluationRubric: [{ ...rubric[0], weight: 60 }] }), null, gradingMode);
  }
});

test('el borrador guarda «Cómo se corrige» y sólo envía la rúbrica cuando se corrige con ella', () => {
  const payload = mode => buildActivityDraftPayload({ ...base, gradingMode: mode }, null);
  assert.equal(payload('RUBRIC').gradingMode, 'RUBRIC');
  assert.deepEqual(payload('RUBRIC').evaluationRubric, rubric);
  for (const mode of ['GRADE', 'UNGRADED']) {
    assert.equal(payload(mode).gradingMode, mode);
    assert.deepEqual(payload(mode).evaluationRubric, []);
  }
  // Cambiar de modo no pierde la rúbrica escrita: vuelve al elegir otra vez con rúbrica.
  assert.deepEqual(draftRubric({ gradingMode: 'GRADE', evaluationRubric: rubric }), []);
  assert.deepEqual(draftRubric({ gradingMode: 'RUBRIC', evaluationRubric: rubric }), rubric);
});

test('una actividad nueva arranca con rúbrica, como en la maqueta', () => {
  const room = { revision: '3', timezone: 'America/Argentina/Buenos_Aires' };
  assert.equal(localActivityDraft(room, 'ASSIGNMENT').activity.gradingMode, 'RUBRIC');
});

test('verdadero o falso es una selección simple válida para la API y el editor', () => {
  const question = trueFalseQuestion();
  assert.equal(question.type, 'SINGLE_CHOICE');
  assert.deepEqual(question.options.map(option => [option.text, option.correct]), [['Verdadero', true], ['Falso', false]]);
  assert.doesNotThrow(() => authoringQuestion({ ...question, prompt: 'El agua hierve a 100 °C al nivel del mar.' }));
  const problem = activityReviewProblem({ ...base, type: 'QUESTIONNAIRE', questions: [question] });
  assert.match(problem.message, /Pregunta 1: Completá la consigna/);
  assert.equal(activityReviewProblem({ ...base, type: 'QUESTIONNAIRE', questions: [{ ...question, prompt: 'Afirmación' }] }), null);
  assert.notEqual(trueFalseQuestion(), trueFalseQuestion(), 'cada pregunta es un objeto nuevo');
});

test('con la actividad iniciada, el modo se cambia con su propio comando', async () => {
  const calls = [];
  const transport = { call: async (path, method, body) => { calls.push({ path, method, body }); return { revision: '8' }; } };
  const api = createActivityAuthoringApi(transport, 'room-1');
  const persistence = createAuthoringPersistence(api, { id: 'act-1', revision: '7' });
  await persistence.gradingMode('ASSIGNMENT', 'UNGRADED');
  assert.deepEqual(calls, [{ path: '/room-1/activities', method: 'POST',
    body: { revision: '7', operation: { action: 'gradingMode', id: 'act-1', gradingMode: 'UNGRADED' } } }]);
  assert.deepEqual(persistence.snapshot(), { id: 'act-1', revision: '8' });
});

test('el editor ofrece «Cómo se corrige», el atajo y el cambio aparte con la actividad iniciada', () => {
  const editor = readFileSync('apps/web/src/features/activity-authoring/drafting/ActivityAuthoring.tsx', 'utf8');
  // 7a.3b: «Cómo se corrige» vive en el paso «Corrección y entrega» y las preguntas, en «La actividad».
  const delivery = readFileSync('apps/web/src/features/activity-authoring/drafting/PasoEntrega.tsx', 'utf8');
  const content = readFileSync('apps/web/src/features/activity-authoring/drafting/PasoActividad.tsx', 'utf8');
  assert.match(delivery, /<GradingModeChoice/);
  assert.match(delivery, /locked=\{activity\.gradingModeLocked\}/);
  assert.match(editor, /gradingMode !== \(activity\.gradingMode \?\? 'GRADE'\) && !activity\.gradingModeLocked/);
  assert.match(content, /<QuestionsWorkspace/);
  const workspace = readFileSync('apps/web/src/features/activity-authoring/drafting/QuestionsWorkspace.tsx', 'utf8');
  assert.match(workspace, /add\(trueFalseQuestion\(\)\)[^]*Agregar verdadero o falso/);
  assert.match(delivery, /\{gradingMode === 'RUBRIC' \? \([^]*?<EvaluationRubricEditor/);
  const choice = readFileSync('apps/web/src/features/activity-authoring/drafting/GradingModeChoice.tsx', 'utf8');
  for (const label of ['Con rúbrica', 'Con nota y comentario', 'Sin nota', 'Cómo se corrige']) assert.ok(choice.includes(label), label);
});
