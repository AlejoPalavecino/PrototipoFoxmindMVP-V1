import test from 'node:test';
import assert from 'node:assert/strict';
import { anthropicSchema } from '../apps/api/src/platform/ai/anthropic-schema.ts';
import { createAnthropicTextTransport } from '../apps/api/src/platform/ai/anthropic-text-transport.ts';
import { studySchemaFor } from '../apps/api/src/modules/study/generation/infrastructure/providers/study-response-schema.ts';
import { GeminiFoxyTextAdapter } from '../apps/api/src/modules/foxy/turns/infrastructure/providers/foxy-adapter.ts';
import { GeminiActivityGenerationAdapter } from '../apps/api/src/modules/activities/generation/infrastructure/providers/activity-adapter.ts';
import { GeminiExtractionAdapter } from '../apps/api/src/modules/curriculum/generation/infrastructure/providers/gemini-adapter.ts';
import { GeminiGradingAiProvider } from '../apps/api/src/modules/grading/assistance/infrastructure/grading-ai/provider.ts';
import { GeminiStudentAiProvider } from '../apps/api/src/modules/grading/student-analysis/infrastructure/student-ai/provider.ts';
import { foxyMaterialRequest } from '../src/core/domain/foxy/foxy-material.ts';
import { foxyQuizRequest, parseFoxyQuiz } from '../src/core/domain/foxy/foxy-quiz.ts';

// Rules of https://platform.claude.com/docs/en/build-with-claude/structured-outputs/schema-rules (read 2026-12-28).
const annotations = ['title', 'description'];
const keywords = new Set(['type', 'properties', 'required', 'additionalProperties', 'items', 'minItems', 'enum', 'const', 'anyOf', ...annotations]);
function violations(schema) {
  const found = [], totals = { optional: 0, unions: 0 };
  (function visit(node, path) {
    for (const key of Object.keys(node)) if (!keywords.has(key)) found.push(`${path}: ${key}`);
    if (node.anyOf) {
      totals.unions++;
      const beside = Object.keys(node).filter(key => key !== 'anyOf' && !annotations.includes(key));
      if (beside.length) found.push(`${path}: anyOf junto a ${beside}`);
      node.anyOf.forEach((branch, index) => visit(branch, `${path}|${index}`));
    } else if (!node.enum && node.const === undefined && typeof node.type !== 'string') found.push(`${path}: sin tipo`);
    if (node.type === 'object') {
      if (node.additionalProperties !== false) found.push(`${path}: additionalProperties`);
      for (const [key, value] of Object.entries(node.properties)) {
        if (!node.required?.includes(key)) totals.optional++;
        visit(value, `${path}.${key}`);
      }
    }
    if (node.minItems !== undefined && ![0, 1].includes(node.minItems)) found.push(`${path}: minItems`);
    if (node.items) visit(node.items, `${path}[]`);
  })(schema, '$');
  // Claude 5.5 and earlier (Haiku 5.5): 24 optional parameters and 16 unions per request.
  if (totals.optional > 24) found.push(`opcionales: ${totals.optional}`);
  if (totals.unions > 16) found.push(`uniones: ${totals.unions}`);
  return found;
}

const configuration = { model: 'synthetic', maxInputTokens: 1000, maxOutputTokens: 1000, deadlineMs: 1000, inputUsdPerMillion: 1, outputUsdPerMillion: 1 };
/** The schema an adapter really sends: the neutral client is replaced by one that only keeps the request. */
async function sent(run) {
  let request;
  await run({ async count(call) { request = call.request(); return 1; }, async generate() { throw new Error('unexpected'); } });
  return request.schema;
}
const signal = new AbortController().signal;
const foxy = (purpose, message) => sent(client => new GeminiFoxyTextAdapter({ client, configuration }).countTokens({ mode: 'GENERAL', purpose, message,
  curriculum: null, sources: [], documents: [], warnings: [], signal }));
const cases = {
  curriculum: () => sent(client => new GeminiExtractionAdapter({ client, configuration }).countStudyPlanTokens({ document: { kind: 'text', text: 'Plan' }, schemaVersion: 'study-plan-v1', signal })),
  activities: () => sent(client => new GeminiActivityGenerationAdapter({ client, configuration }).countActivityTokens({ type: 'ASSIGNMENT', unit: { id: 'u', name: 'U' },
    topics: [{ id: 't', name: 'T' }], objective: 'O', groupLevel: '1', difficulty: 'MEDIUM', durationMinutes: 30, context: 'C', counts: { assignment: 1, development: 0, singleChoice: 0, multipleChoice: 0 },
    sources: [], schemaVersion: 'activity-proposal-v1', signal })),
  grading: () => sent(client => new GeminiGradingAiProvider(client, configuration).countGradingAiTokens({ signal,
    evidence: { type: 'ASSIGNMENT', instructions: 'I', rubric: 'R', questions: [], answers: [], files: [] } })),
  analysis: () => sent(client => new GeminiStudentAiProvider(client, configuration).countStudentAiTokens({ evidence: {}, signal })),
  'foxy chat': () => foxy('CHAT', 'Hola'),
  'foxy plan': () => foxy('LESSON_PLAN', 'Plan'),
  'foxy material': () => foxy('STUDY_MATERIAL', foxyMaterialRequest('apunte', 'Células')),
};
for (const format of ['CHOICE', 'TRUE_FALSE', 'MIXED', 'MULTIPLE', 'DEVELOPMENT', 'ALL_FORMATS'])
  cases[`foxy quiz ${format}`] = () => foxy('ACTIVITY_IDEAS', foxyQuizRequest(5, 'Células', format));
const topics = [{ id: 't1' }, { id: 't2' }], sources = Array.from({ length: 20 }, (_, index) => ({ id: `s${index}`, version: 'v1' }));
for (const action of ['CHAT', 'EXPLANATION', 'NOTE', 'OUTLINE', 'PLAN', 'QUIZ', 'EXERCISE', 'MOCK_EXAM', 'REVIEW_PLAN'])
  cases[`study ${action}`] = () => studySchemaFor({ action, topics, sources, questionCount: 5, ...(action === 'REVIEW_PLAN' ? { reviewCount: 3 } : {}) });
cases['study feedback'] = () => studySchemaFor({ action: 'CHAT', topics, sources, questionCount: 5, feedbackQuestionIds: ['q1', 'q2'] });

for (const [name, build] of Object.entries(cases)) test(`Claude acepta el formato de ${name}`, async () => {
  const original = await build(), before = JSON.stringify(original);
  const adapted = anthropicSchema(original);
  assert.deepEqual(violations(adapted), []);
  assert.equal(JSON.stringify(original), before, 'el formato original, que usa Gemini, no cambia');
  if (original.properties) assert.deepEqual(Object.keys(adapted.properties), Object.keys(JSON.parse(before).properties), 'el orden de los campos sostiene el texto progresivo');
});

test('los dos chats piden los campos en el orden que necesita el texto progresivo', async () => {
  for (const [name, header] of [['foxy chat', ['schemaVersion', 'status', 'title', 'markdown']], ['study CHAT', ['status', 'title', 'markdown']]]) {
    const original = await cases[name](), adapted = anthropicSchema(original);
    assert.deepEqual(Object.keys(adapted.properties).slice(0, header.length), header, name);
    // Claude writes required fields first and in declaration order; an optional one could move after the text.
    assert.ok(header.every(key => adapted.required.includes(key)), name);
    if (original.propertyOrdering) assert.deepEqual(original.propertyOrdering, Object.keys(original.properties), name);
  }
});

test('las cantidades que el formato no puede imponer quedan escritas para el modelo', () => {
  const adapted = anthropicSchema({ type: 'object', propertyOrdering: ['a'], additionalProperties: false, required: ['a'],
    properties: { a: { type: 'array', minItems: 5, maxItems: 5, items: { type: 'integer', minimum: 1 } } } });
  assert.match(adapted.properties.a.description, /minItems: 5/u);
  assert.match(adapted.properties.a.description, /maxItems: 5/u);
  assert.match(adapted.properties.a.items.description, /minimum: 1/u);
  assert.doesNotMatch(JSON.stringify(adapted), /propertyOrdering/u);
});

test('el conteo y la generación mandan el mismo formato adaptado', async () => {
  const seen = [];
  const client = { messages: { countTokens: async body => { seen.push(body); return { input_tokens: 1 }; },
    create: async body => { seen.push(body); return { content: [], stop_reason: 'end_turn' }; } } };
  const transport = createAnthropicTextTransport({ apiKey: 'synthetic', deadlineMs: 1000, client });
  const input = { model: 'claude-haiku-5-5', system: '', schema: await cases.activities(), maxOutputTokens: 10, signal, messages: [{ role: 'user', parts: [{ kind: 'text', text: 'x' }] }] };
  await transport.count(input); await transport.generate(input);
  for (const body of seen) {
    assert.deepEqual(violations(body.output_config.format.schema), []);
    assert.equal(Object.hasOwn(body, 'system'), false, 'una instrucción vacía no se manda');
  }
  assert.deepEqual(seen[0].output_config.format, seen[1].output_config.format);
});

test('un verdadero o falso con más de dos opciones se rechaza aunque el proveedor no lo impida', () => {
  const quiz = count => ({ objective: 'O', instructions: 'I', questions: [{ prompt: 'P', options: Array.from({ length: count },
    (_, index) => ({ text: `Opción ${index}`, correct: index === 0, feedback: 'F' })) }] });
  assert.equal(parseFoxyQuiz(quiz(2), 1, 'TRUE_FALSE').questions.length, 1);
  assert.throws(() => parseFoxyQuiz(quiz(3), 1, 'TRUE_FALSE'), /INVALID_INPUT/u);
  assert.equal(parseFoxyQuiz(quiz(3), 1, 'CHOICE').questions.length, 1);
});
