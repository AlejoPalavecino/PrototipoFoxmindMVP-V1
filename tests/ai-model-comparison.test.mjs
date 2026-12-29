import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { blindSamples, comparisonCases, defaultCandidates, planComparison, readCandidates, runComparison, summarize } from '../scripts/ai-model-comparison.mjs';

const limits = { maxInputTokens: 100_000, maxOutputTokens: 1_000, deadlineMs: 5_000 };
const candidates = [
  { label: 'uno', provider: 'gemini', model: 'm-uno', inputUsdPerMillion: 1, outputUsdPerMillion: 10 },
  { label: 'dos', provider: 'anthropic', model: 'm-dos', inputUsdPerMillion: 2, outputUsdPerMillion: 20 },
];
const chat = comparisonCases.filter(item => item.id === 'foxy-chat');
const answer = markdown => JSON.stringify({ schemaVersion: 'foxy-text-response-v1', status: 'READY', title: 'T', markdown, references: [], warnings: [], missingInformation: [] });
const usage = { inputTokens: 100, outputTokens: 50, reasoningTokens: null, cachedInputTokens: null };
function synthetic(calls, text = answer('Una explicación')) {
  return candidate => ({ provider: candidate.provider, async count() { return 100; },
    async generate() { calls.push(candidate.label); return { text, finish: 'stop', usage }; },
    async stream(_input, preview) { calls.push(candidate.label); preview(text); return { text, finish: 'stop', usage }; } });
}

test('el plan recorre las seis tareas por el camino real sin llamar a ningún proveedor', async () => {
  assert.deepEqual([...new Set(comparisonCases.map(item => item.task))].sort(), ['activities', 'analysis', 'curriculum', 'foxy', 'grading', 'study']);
  const plan = await planComparison({ cases: comparisonCases, candidates, repeats: 2, limits });
  assert.equal(plan.generations, comparisonCases.length * 4);
  assert.ok(plan.rows.every(row => row.estimatedInputTokens > 50));
  const worst = plan.rows.reduce((sum, row) => sum + 2 * candidates.reduce((total, item) =>
    total + (row.estimatedInputTokens * item.inputUsdPerMillion + limits.maxOutputTokens * item.outputUsdPerMillion) / 1e6, 0), 0);
  assert.ok(Math.abs(plan.maximumUsd - worst) < 1e-9);
});

test('mide primer texto, total y costo, y alterna el orden de los modelos', async () => {
  const calls = [];
  const run = await runComparison({ cases: chat, candidates, repeats: 2, limits, maxUsd: 1, transportFor: synthetic(calls) });
  assert.deepEqual(calls, ['uno', 'dos', 'dos', 'uno']);
  assert.ok(run.results.every(item => item.code === 'OK' && item.firstTextMs !== null && item.firstTextMs <= item.totalMs));
  const one = run.results.find(item => item.candidate === 'uno');
  assert.equal(one.usd, (100 * 1 + 50 * 10) / 1e6);
  assert.ok(Math.abs(run.spentUsd - 2 * (600 + 1200) / 1e6) < 1e-12);
});

test('corta antes de mandar un pedido que podría pasar el tope', async () => {
  const calls = [];
  const worstOne = (100 * 1 + 1000 * 10) / 1e6;
  const run = await runComparison({ cases: chat, candidates: [candidates[0]], repeats: 3, limits, maxUsd: worstOne + 0.0001, transportFor: synthetic(calls) });
  assert.equal(calls.length, 1); assert.deepEqual(run.results.map(item => item.code), ['OK', 'TOPE_DE_GASTO', 'TOPE_DE_GASTO']);
  assert.ok(run.spentUsd <= worstOne + 0.0001);
});

test('sin consumo informado se cuenta el máximo posible', async () => {
  const transportFor = () => ({ provider: 'gemini', async count() { return 100; }, async generate() { throw new Error('secreto'); }, async stream() { throw new Error('secreto'); } });
  const run = await runComparison({ cases: chat, candidates: [candidates[0]], repeats: 1, limits, maxUsd: 1, transportFor });
  assert.equal(run.results[0].code, 'PROVIDER_OUTCOME_UNKNOWN'); assert.equal(run.spentUsd, (100 + 10_000) / 1e6);
  assert.doesNotMatch(JSON.stringify(run), /secreto/u);
});

test('una respuesta que FoxMind rechaza cuenta como inválida y conserva su costo', async () => {
  const run = await runComparison({ cases: chat, candidates: [candidates[0]], repeats: 1, limits, maxUsd: 1, transportFor: synthetic([], '{"otro":1}') });
  assert.equal(run.results[0].code, 'INVALID_AI_OUTPUT'); assert.ok(run.results[0].usd > 0); assert.equal(run.results[0].output, null);
  assert.equal(summarize(run.results)[0].valid, 0);
});

test('una respuesta bien formada que la cola de FoxMind rechaza no cuenta como válida', async () => {
  const option = (text, correct) => ({ text, correct, feedback: 'F' });
  const quiz = count => JSON.stringify({ schemaVersion: 'foxy-text-response-v1', status: 'READY', title: 'T', markdown: 'Quiz', references: [], warnings: [], missingInformation: [],
    quiz: { objective: 'O', instructions: 'I', questions: Array.from({ length: count }, (_, index) => ({ prompt: `Pregunta ${index}`, options: [option('A', true), option('B', false), option('C', false)] })) } });
  const grading = points => JSON.stringify({ schemaVersion: 'grading-proposal-v2', overallGrade: null, overallFeedback: 'Bien', rubricMarks: [], warnings: [],
    questions: [{ ref: 'Q1', points, feedback: 'Falta nombrar la ósmosis' }] });
  const plan = topics => JSON.stringify({ units: [{ name: 'La célula', topics }], warnings: [] });
  for (const [id, good, bad] of [['foxy-quiz', quiz(5), quiz(6)], ['correccion', grading('3'), grading('9')], ['programa', plan([{ name: 'Ósmosis' }]), plan('Ósmosis')]]) {
    const codes = [];
    for (const text of [good, bad]) codes.push((await runComparison({ cases: comparisonCases.filter(item => item.id === id), candidates: [candidates[0]], repeats: 1, limits, maxUsd: 1,
      transportFor: synthetic([], text) })).results[0].code);
    assert.deepEqual(codes, ['OK', 'INVALID_AI_OUTPUT'], id);
  }
});

test('las muestras no dicen qué modelo las escribió y la clave va aparte', async () => {
  const run = await runComparison({ cases: chat, candidates, repeats: 1, limits, maxUsd: 1, transportFor: synthetic([]) });
  const { samples, key } = blindSamples(run.results, () => 0);
  assert.doesNotMatch(samples, /m-uno|m-dos|gemini|anthropic|\buno\b|\bdos\b/iu);
  assert.match(samples, /Una explicación/u);
  assert.deepEqual(key.map(item => item.candidate).sort(), ['dos', 'uno']);
  assert.ok(key.every(item => samples.includes(`Muestra ${item.sample}`)));
});

test('los modelos se validan antes de correr', () => {
  assert.equal(readCandidates(defaultCandidates).length, 3);
  for (const bad of [[], [{ ...candidates[0], provider: 'otro' }], [{ ...candidates[0], inputUsdPerMillion: 0 }], [candidates[0], candidates[0]], [{ ...candidates[0], apiKey: 'x' }]])
    assert.throws(() => readCandidates(bad));
});

function cli(args, env = {}) {
  const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('AI_') && key !== 'NODE_TEST_CONTEXT'));
  return spawnSync(process.execPath, ['--experimental-transform-types', '--disable-warning=ExperimentalWarning', 'scripts/compare-ai-models.mjs', ...args],
    { encoding: 'utf8', env: { ...clean, ...env }, windowsHide: true, timeout: 60_000 });
}
test('sin opciones sólo muestra el plan; en modo real exige tope y claves', () => {
  const dry = cli([]);
  assert.equal(dry.status, 0, dry.stderr); assert.match(dry.stdout, /No se llamó a ningún proveedor/u); assert.match(dry.stdout, /Costo máximo/u);
  const uncapped = cli(['--live']); assert.equal(uncapped.status, 1); assert.match(uncapped.stderr, /--max-usd/u);
  const keyless = cli(['--live', '--max-usd', '1']); assert.equal(keyless.status, 1); assert.match(keyless.stderr, /AI_API_KEY/u);
  const partial = cli(['--live', '--max-usd', '1'], { AI_API_KEY: 'sintetica' });
  assert.equal(partial.status, 1); assert.match(partial.stderr, /AI_ANTHROPIC_API_KEY/u); assert.doesNotMatch(partial.stderr + partial.stdout, /sintetica/u);
  assert.equal(cli(['--otra']).status, 1);
});
