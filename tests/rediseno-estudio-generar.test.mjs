import test from 'node:test';
import assert from 'node:assert/strict';
import { executeStudy } from '../apps/api/src/modules/study/generation/application/study-engine.ts';
import { prepareStudyGeneration } from '../apps/api/src/modules/study/generation/application/study-generation.ts';
import { prepareStudyImage, reserveStudyImage } from '../apps/api/src/modules/study/generation/application/study-image.ts';
import { validateStudyCommand } from '../apps/api/src/modules/study/domain/command-policy.ts';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { readFileSync } from 'node:fs';

const conversationId = '11111111-1111-4111-8111-111111111111';
const requestId = '22222222-2222-4222-8222-222222222222';
const topics = [{ id: 't1', title: 'Célula' }, { id: 't2', title: 'Membrana' }];
const folder = () => ({
  status: 'ACTIVE', owner_id: 'o', id: 'f',
  state: { fields: { units: [{ title: 'Unidad 1', topics }] }, practices: [], creations: [], exams: [], memory: {},
    conversations: [{ id: conversationId, turns: [] }] },
});
const code = expected => error => error?.code === expected;

const sources = [{ id: 's1', version: 'v1', title: 'Biología', text: 'Las células poseen membrana.' }];
const refs = [{ id: 's1', version: 'v1' }];
async function explanationPrompt(explanationStyle) {
  let system = '';
  const provider = { async generate(input) {
    system = input.system;
    return { status: 'COMPLETE', title: 'La célula', markdown: '## La célula\n\nTexto.', sourceRefs: refs, missingInformation: [] };
  } };
  await executeStudy({ action: 'EXPLANATION', message: 'Explicame', topics: [topics[0]], sources,
    ...(explanationStyle ? { explanationStyle } : {}) }, provider);
  return system;
}

test('ES-9: «Cómo te lo explico» llega al modelo y sin elección Foxy decide', async () => {
  assert.match(await explanationPrompt('EXAMPLE'), /con un ejemplo de todos los días/u);
  assert.match(await explanationPrompt('STEPS'), /paso a paso: presentá cada movimiento en orden/u);
  assert.match(await explanationPrompt('ANALOGY'), /con una analogía: proponé una imagen/u);
  assert.doesNotMatch(await explanationPrompt(), /El estudiante pidió la explicación/u);
});

test('ES-9: el estilo sólo vale para Explicame un tema y con un valor conocido', async () => {
  const provider = { async generate() { throw new Error('no debería llamarse'); } };
  await assert.rejects(executeStudy({ action: 'NOTE', message: 'x', topics: [topics[0]], sources, explanationStyle: 'STEPS' }, provider));
  await assert.rejects(executeStudy({ action: 'EXPLANATION', message: 'x', topics: [topics[0]], sources, explanationStyle: 'CUENTO' }, provider));
  const ports = { sources: {}, files: undefined };
  await assert.rejects(prepareStudyGeneration({}, folder(), { action: 'GENERATE', kind: 'NOTE', explanationStyle: 'STEPS' }, ports), code('INVALID_INPUT'));
  await assert.rejects(prepareStudyGeneration({}, folder(), { action: 'GENERATE', kind: 'EXPLANATION', explanationStyle: 'CUENTO' }, ports), code('INVALID_INPUT'));
});

test('ES-9: GENERATE acepta el campo nuevo y sigue rechazando los desconocidos', () => {
  assert.doesNotThrow(() => validateStudyCommand(folder(), { action: 'GENERATE', kind: 'EXPLANATION', explanationStyle: 'STEPS' }));
  assert.throws(() => validateStudyCommand(folder(), { action: 'GENERATE', kind: 'EXPLANATION', estilo: 'STEPS' }), code('INVALID_INPUT'));
});

test('ES-9: la imagen lleva a lo sumo un tema del plan y lo guarda en el pedido', () => {
  const base = { action: 'GENERATE', kind: 'IMAGE', conversationId, requestId, message: 'Una célula con su membrana' };
  const row = folder();
  const plan = prepareStudyImage(row, { ...base, topicIds: ['t2'] });
  assert.deepEqual(plan.topicIds, ['t2']);
  assert.deepEqual(plan.input, { message: 'Una célula con su membrana', topic: 'Membrana' });
  reserveStudyImage(row, plan, { newId: () => '33333333-3333-4333-8333-333333333333' });
  assert.deepEqual(row.state.conversations[0].turns[0].generation.topicIds, ['t2']);
  assert.deepEqual(prepareStudyImage(folder(), base).input, { message: 'Una célula con su membrana' });
  assert.deepEqual(prepareStudyImage(folder(), { ...base, topicIds: [] }).topicIds, []);
  assert.throws(() => prepareStudyImage(folder(), { ...base, topicIds: ['t1', 't2'] }), code('INVALID_INPUT'));
  assert.throws(() => prepareStudyImage(folder(), { ...base, topicIds: ['otro'] }), code('INVALID_INPUT'));
  assert.throws(() => prepareStudyImage(folder(), { ...base, sourceIds: [] }), code('INVALID_INPUT'));
  const images = readFileSync('apps/api/src/bootstrap/study-images.ts', 'utf8');
  assert.match(images, /Tema de estudio al que pertenece: \$\{topic\}/u);
});

test('ES-9: el cliente manda el estilo y el tema de la imagen, y el reintento los conserva', () => {
  const { studyGenerationData } = loadTsModule('apps/web/src/features/study/model/study-transitions.ts');
  const { studyGenerationRetryData } = loadTsModule('apps/web/src/features/study/model/study-generation.ts');
  assert.equal(studyGenerationData('EXPLANATION', 'x', ['t1'], 5, 'MEDIUM', { explanationStyle: 'ANALOGY' }).explanationStyle, 'ANALOGY');
  assert.ok(!('explanationStyle' in studyGenerationData('EXPLANATION', 'x', ['t1'], 5, 'MEDIUM')));
  assert.ok(!('explanationStyle' in studyGenerationData('NOTE', 'x', ['t1'], 5, 'MEDIUM', { explanationStyle: 'ANALOGY' })));
  assert.deepEqual(studyGenerationData('IMAGE', ' Una célula ', ['t1', 't2'], 5, 'MEDIUM', { imageTopicId: 't2' }).topicIds, ['t2']);
  assert.deepEqual(studyGenerationData('IMAGE', 'Una célula', ['t1', 't2'], 5, 'MEDIUM').topicIds, []);
  const retry = studyGenerationRetryData({ kind: 'EXPLANATION', message: 'm', topicIds: ['t1'], questionCount: 5, difficulty: 'MEDIUM', explanationStyle: 'STEPS' });
  assert.equal(retry.explanationStyle, 'STEPS');
});
