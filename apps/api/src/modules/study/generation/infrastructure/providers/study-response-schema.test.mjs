import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { studySchemaFor } from './study-response-schema.ts';
import { createGeminiStudyProvider } from './study-adapter.ts';
import { executeStudy } from '../../application/study-engine.ts';

test('schema identifiers and quantity come from structured authorized context', () => {
  const context = { topics: [{ id: 'topic' }], sources: [{ id: 'file', version: 'v1' }], questionCount: 3 };
  const schema = studySchemaFor(context);
  const questions = schema.properties.practice.properties.questions;
  assert.deepEqual(questions.items.properties.topicId.enum, ['topic']);
  // La cantidad la exige el motor; en el formato va como descripción.
  assert.equal(questions.description, 'Exactamente 3 preguntas.');
  assert.deepEqual([questions.minItems, questions.maxItems], [undefined, undefined]);
  assert.deepEqual(schema.properties.sourceRefs.items.anyOf[0].properties.version.enum, ['v1']);
});

test('engine supplies schema context independently from rendered prompt', async () => {
  let dispatched;
  const input = { action: 'NOTE', message: 'Apunte', topics: [{ id: 'topic', title: 'Tema' }],
    sources: [{ id: 'file', version: 'v1', title: 'Fuente', text: 'Contenido' }], questionCount: 4 };
  await executeStudy(input, { generate: async request => {
    dispatched = request;
    return { status: 'COMPLETE', title: 'Apunte', markdown: 'Contenido', sourceRefs: [{ id: 'file', version: 'v1' }], missingInformation: [] };
  } });
  assert.deepEqual(dispatched.context, { action: 'NOTE', topics: [{ id: 'topic' }], sources: [{ id: 'file', version: 'v1' }], questionCount: 4 });
  assert.deepEqual(studySchemaFor(dispatched.context), studySchemaFor({ ...dispatched, prompt: 'texto arbitrario' }.context));
});

const source = { id: 'file', version: 'v1', title: 'Mitosis', text: 'En metafase se alinean los cromosomas.' };
const sourceRefs = [{ id: source.id, version: source.version }];
const feedback = [{ optionId: 'a', text: 'La alineación ocurre en metafase.' }, { optionId: 'b', text: 'En anafase las cromátidas se separan.' }];
const optionQuestion = { id: 'q', topicId: 'topic', type: 'SINGLE', prompt: '¿En qué fase se alinean los cromosomas?',
  options: [{ id: 'a', text: 'Metafase' }, { id: 'b', text: 'Anafase' }], correctOptionIds: ['a'], scoringRule: 'EXACT',
  explanation: 'En metafase se alinean los cromosomas.', sourceRefs };
const developmentQuestion = { ...optionQuestion, id: 'q2', type: 'DEVELOPMENT', prompt: 'Explicá qué ocurre en metafase.', options: [], correctOptionIds: [] };

async function studyWithGeminiFixture(action, questions) {
  const requests = [];
  const client = {
    async countTokens() { return { totalTokens: 50 }; },
    async generateContent(request) {
      requests.push(request);
      const text = JSON.stringify({ status: 'COMPLETE', title: 'Mitosis', markdown: '', sourceRefs, missingInformation: [],
        practice: { title: 'Práctica de mitosis', questions } });
      return { candidates: [{ finishReason: 'STOP', content: { parts: [{ text }] } }], usageMetadata: { promptTokenCount: 50, candidatesTokenCount: 80 } };
    },
  };
  const database = { $transaction: async run => run({ async $queryRawUnsafe(sql) {
    if (sql.includes('AS running')) return [{ running: 0n }];
    if (sql.includes('AS owned')) return [{ owned: false }];
    if (sql.startsWith('INSERT INTO study_ai_dispatches')) return [{ id: 'dispatch' }];
    if (sql.startsWith('SELECT dispatch_count')) return [{ dispatch_count: 0 }];
    if (sql.startsWith('SELECT request_count')) return [{ request_count: 0, total: '0' }];
    return [];
  } }) };
  const configuration = { backend: 'gemini-developer', model: 'synthetic', apiKey: 'synthetic-only', maxInputTokens: 10000,
    maxOutputTokens: 1000, deadlineMs: 5000, maxConcurrency: 1, dailyGlobalRequests: 20,
    dailyBudgetUsd: 1, inputUsdPerMillion: 0, outputUsdPerMillion: 0 };
  const provider = createGeminiStudyProvider(configuration, database, randomUUID(), randomUUID(), undefined, client, { flow: 'tool' });
  const result = await executeStudy({ action, message: 'Prepará una práctica sobre metafase.', topics: [{ id: 'topic', title: 'Mitosis' }],
    questionCount: questions.length, sources: [source] }, provider);
  assert.equal(requests.length, 1);
  return { result, questionSchema: requests[0].config.responseJsonSchema.properties.practice.properties.questions.items };
}

test('a new Gemini quiz requires and preserves feedback for every option and an empty list for development', async () => {
  const { result, questionSchema } = await studyWithGeminiFixture('QUIZ', [
    { ...optionQuestion, optionFeedback: feedback }, { ...developmentQuestion, optionFeedback: [] },
  ]);
  assert.ok(questionSchema.required.includes('optionFeedback'));
  assert.deepEqual(result.practice.questions[0].optionFeedback, feedback);
  assert.deepEqual(result.practice.questions[1].optionFeedback, []);
});

test('a new Gemini quiz rejects missing, partial or unrelated option feedback and feedback on development', async () => {
  for (const [label, question] of [
    ['no field', optionQuestion],
    ['partial', { ...optionQuestion, optionFeedback: [feedback[0]] }],
    ['foreign option', { ...optionQuestion, optionFeedback: [feedback[0], { optionId: 'other', text: 'No corresponde.' }] }],
    ['duplicate option', { ...optionQuestion, optionFeedback: [feedback[0], feedback[0]] }],
    ['empty text', { ...optionQuestion, optionFeedback: [feedback[0], { optionId: 'b', text: ' ' }] }],
    ['development without the list', developmentQuestion],
    ['development with option feedback', { ...developmentQuestion, optionFeedback: feedback }],
  ]) await assert.rejects(studyWithGeminiFixture('QUIZ', [question]), { code: 'AI_UNAVAILABLE' }, label);
});

test('Gemini mock exams and exercises keep general explanations without option feedback', async () => {
  for (const action of ['MOCK_EXAM', 'EXERCISE']) {
    const { result, questionSchema } = await studyWithGeminiFixture(action, [optionQuestion, developmentQuestion]);
    assert.ok(!questionSchema.required.includes('optionFeedback'));
    assert.ok(!Object.hasOwn(questionSchema.properties, 'optionFeedback'));
    assert.equal(result.practice.questions[0].explanation, optionQuestion.explanation);
    assert.ok(!Object.hasOwn(result.practice.questions[0], 'optionFeedback'));
  }
});

test('NOTE pide el documento FoxMind con bloques tipados en lugar de Markdown libre', () => {
  const schema = studySchemaFor({ action: 'NOTE', sources: [{ id: 'file', version: 'v1' }] });
  assert.deepEqual(schema.required, ['status', 'title', 'document', 'sourceRefs', 'missingInformation']);
  assert.equal('markdown' in schema.properties, false);
  const [document, nothing] = schema.properties.document.anyOf;
  assert.deepEqual(nothing, { type: 'null' });
  assert.equal(document.additionalProperties, false);
  assert.ok(document.properties.sections.items.properties.blocks.items.anyOf.length >= 9);
  const explanation = studySchemaFor({ action: 'EXPLANATION' });
  assert.ok(explanation.required.includes('markdown'));
  assert.equal('document' in explanation.properties, false);
});

test('F1: la práctica pide extensión y criterios, y la devolución de desarrollo pide una evaluación por pregunta', () => {
  const practiceItem = studySchemaFor({ action: 'EXERCISE', topics: [{ id: 't1' }], sources: [{ id: 's1', version: 'v1' }], questionCount: 2 })
    .properties.practice.properties.questions.items;
  assert.deepEqual(practiceItem.properties.type.enum, ['SINGLE', 'MULTIPLE', 'TRUE_FALSE', 'DEVELOPMENT']);
  assert.ok(practiceItem.required.includes('length') && practiceItem.required.includes('criteria'));
  const feedback = studySchemaFor({ action: 'CHAT', topics: [{ id: 't1' }], sources: [{ id: 's1', version: 'v1' }], questionCount: 5, feedbackQuestionIds: ['a', 'b'] });
  assert.ok(feedback.required.includes('evaluations'));
  assert.equal(feedback.properties.practice, undefined);
  const evaluations = feedback.properties.evaluations;
  assert.equal(evaluations.minItems, 2);
  assert.equal(evaluations.maxItems, 2);
  assert.deepEqual(evaluations.items.properties.questionId.enum, ['a', 'b']);
  assert.deepEqual(evaluations.items.properties.level.enum, ['ACHIEVED', 'PARTIAL', 'REVIEW']);
  assert.deepEqual(evaluations.items.properties.sourceRef, feedback.properties.sourceRefs.items);
});
