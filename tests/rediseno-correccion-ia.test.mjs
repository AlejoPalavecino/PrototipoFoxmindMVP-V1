import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GradingAiService } from '../apps/api/src/modules/grading/assistance/application/grading-ai/service.ts';

// Corte 14a (AU-1, AT-16): «Corregir con Foxy» a pedido, una propuesta vigente por entrega.
const room = '11111111-1111-4111-8111-111111111111', attempt = '22222222-2222-4222-8222-222222222222';
const activity = '33333333-3333-4333-8333-333333333333', teacher = '44444444-4444-4444-8444-444444444444';
const request = id => ({ requestId: id ?? crypto.randomUUID(), revision: '2' });
const exhausted = { availableMicrousd: 0, renewsAt: '2027-01-01T03:00:00.000Z' };

function fake({ available = true, budget = true, published = false, mode = 'GRADED', jobs = [], epoch = 0n } = {}) {
  const inserted = [];
  const context = { room: { revision: 2n, ai_grading_epoch: epoch, archived_at: null }, activity: { id: activity, grading_mode: mode },
    grade: published ? { is_published: true } : null };
  const repository = {
    bodyHash: () => 'hash', currentSnapshot: async () => ({}), apply: async () => [], discard: async () => [],
    job: async () => jobs.slice(-1),
    jobByRequest: async (_tx, input) => jobs.filter(job => job.request_id === input.requestId && job.owner_id === input.ownerId),
    exhaustedMonthlyBudget: async () => budget ? null : exhausted,
    request: async (_tx, input) => {
      const job = { id: crypto.randomUUID(), owner_id: input.ownerId, classroom_id: input.classroomId, activity_id: input.activityId,
        attempt_id: input.attemptId, request_id: input.requestId, epoch, state: 'QUEUED', snapshot_hash: null, proposal: null, error_code: null };
      inserted.push(input); jobs.push(job); return [job];
    },
  };
  const writes = [];
  const service = new GradingAiService({ ports: { gradingAiAvailable: available },
    run: async (_request, write, callback) => callback({}, { id: teacher }) },
  { gradingContext: async (_tx, _actor, _room, _attempt, write) => { writes.push(write); return context; }, savePrivateGrading: async () => {} },
  repository);
  return { service, inserted, jobs, writes };
}
const job = (state, extra = {}) => ({ id: crypto.randomUUID(), owner_id: teacher, classroom_id: room, activity_id: activity, attempt_id: attempt,
  request_id: crypto.randomUUID(), epoch: 0n, state, snapshot_hash: null, proposal: null, error_code: null, ...extra });

test('pedir crea un trabajo MANUAL en cola, con la entrega bloqueada para escribir', async () => {
  const f = fake();
  const view = await f.service.requestGradingAi({}, room, attempt, request());
  assert.equal(view.state, 'QUEUED');
  assert.deepEqual(f.writes, [true]);
  assert.equal(f.inserted.length, 1);
  assert.deepEqual({ ...f.inserted[0], requestId: undefined }, { classroomId: room, activityId: activity, attemptId: attempt, ownerId: teacher, requestId: undefined });
});

test('el mismo requestId devuelve el mismo trabajo sin volver a descontar', async () => {
  const f = fake(); const body = request();
  const first = await f.service.requestGradingAi({}, room, attempt, body);
  const again = await f.service.requestGradingAi({}, room, attempt, body);
  assert.equal(again.id, first.id); assert.equal(f.inserted.length, 1);
});

test('un requestId usado para otra entrega es un conflicto', async () => {
  const f = fake({ jobs: [job('QUEUED', { attempt_id: '55555555-5555-4555-8555-555555555555', request_id: '66666666-6666-4666-8666-666666666666' })] });
  await assert.rejects(f.service.requestGradingAi({}, room, attempt, request('66666666-6666-4666-8666-666666666666')), /CONFLICT/);
  assert.equal(f.inserted.length, 0);
});

test('una propuesta en curso o lista se devuelve en lugar de pedir otra', async () => {
  for (const state of ['QUEUED', 'RUNNING', 'READY']) {
    const existing = job(state); const f = fake({ jobs: [existing] });
    const view = await f.service.requestGradingAi({}, room, attempt, request());
    assert.equal(view.id, existing.id); assert.equal(f.inserted.length, 0, state);
  }
});

test('después de usarla, descartarla o si falló se puede volver a pedir', async () => {
  for (const state of ['APPLIED', 'DISCARDED', 'FAILED']) {
    const f = fake({ jobs: [job(state)] });
    const view = await f.service.requestGradingAi({}, room, attempt, request());
    assert.equal(view.state, 'QUEUED'); assert.equal(f.inserted.length, 1, state);
  }
});

test('una propuesta vencida por el epoch del aula no impide pedir otra', async () => {
  const f = fake({ epoch: 1n, jobs: [job('READY', { epoch: 0n })] });
  assert.equal((await f.service.requestGradingAi({}, room, attempt, request())).state, 'QUEUED');
  assert.equal(f.inserted.length, 1);
});

test('sin saldo mensual no se crea el trabajo y se informa el motivo con el saldo y la renovación (P3)', async () => {
  const f = fake({ budget: false });
  assert.deepEqual(await f.service.requestGradingAi({}, room, attempt, request()),
    { id: null, state: 'FAILED', snapshotHash: null, proposal: null, error: 'AI_MONTHLY_BUDGET_EXCEEDED', quota: exhausted });
  assert.equal(f.inserted.length, 0);
});

test('sin IA global la corrección no está disponible', async () => {
  const f = fake({ available: false });
  await assert.rejects(f.service.requestGradingAi({}, room, attempt, request()), /SERVICE_UNAVAILABLE/);
  assert.equal(f.inserted.length, 0);
});

test('una entrega publicada, sin nota o con otra revisión no se puede pedir', async () => {
  for (const [options, body] of [[{ published: true }, request()], [{ mode: 'UNGRADED' }, request()], [{}, { ...request(), revision: '3' }]]) {
    const f = fake(options);
    await assert.rejects(f.service.requestGradingAi({}, room, attempt, body), /CONFLICT/);
    assert.equal(f.inserted.length, 0);
  }
});

test('el cuerpo exige requestId y revision, nada más', async () => {
  const f = fake();
  for (const body of [{}, { requestId: 'x', revision: '2' }, { ...request(), extra: 1 }])
    await assert.rejects(async () => f.service.requestGradingAi({}, room, attempt, body), /INVALID_INPUT/);
});

test('confirmar una entrega ya no encola la corrección con IA', () => {
  for (const file of ['apps/api/src/modules/participation/practical-submissions/application/practical-submissions.ts',
    'apps/api/src/modules/participation/questionnaires/application/questionnaire-attempts.ts',
    'apps/api/src/bootstrap/academic-student-composition.ts'])
    assert.doesNotMatch(readFileSync(file, 'utf8'), /enqueueSubmittedAttemptGradingAi|grading-ai\/enqueue/u, file);
});

test('la cola y el runtime ya no dependen del interruptor del aula', () => {
  for (const file of ['apps/api/src/modules/grading/assistance/infrastructure/grading-ai/sql-queue.ts',
    'apps/api/src/modules/grading/assistance/infrastructure/grading-ai/runtime.ts'])
    assert.doesNotMatch(readFileSync(file, 'utf8'), /ai_grading_enabled/u, file);
});

// Corte 14b (D-C1, AT-13): un nivel por criterio de la rúbrica.
import { proposalRubricMarks, validateGradingAiProposal } from '../src/core/domain/grading/grading-ai.ts';
import { createGradingAiSnapshot } from '../apps/api/src/modules/grading/assistance/infrastructure/grading-ai/snapshot.ts';
const body = { overallGrade: '8.00', overallFeedback: 'Bien', questions: [], warnings: [] };
const assignment = criteria => ({ type: 'ASSIGNMENT', questions: [], ...(criteria ? { criteria } : {}) });

test('14b: con rúbrica la propuesta trae un nivel por criterio, sin repetir ni faltar', () => {
  const marks = [{ criterionIndex: 1, level: 'INITIAL' }, { criterionIndex: 0, level: 'ACHIEVED' }];
  const proposal = validateGradingAiProposal({ schemaVersion: 'grading-proposal-v2', ...body, rubricMarks: marks }, assignment(2));
  assert.deepEqual(proposalRubricMarks(proposal), [{ criterionIndex: 0, score: '10' }, { criterionIndex: 1, score: '3' }]);
  for (const rubricMarks of [marks.slice(0, 1), [...marks, { criterionIndex: 2, level: 'ACHIEVED' }], [marks[0], { ...marks[0] }],
    [{ criterionIndex: 0, level: 'LOGRADO' }, marks[0]], [{ criterionIndex: 0.5, level: 'ACHIEVED' }, marks[0]],
    [{ criterionIndex: 0, level: 'ACHIEVED', extra: 1 }, marks[0]]])
    assert.throws(() => validateGradingAiProposal({ schemaVersion: 'grading-proposal-v2', ...body, rubricMarks }, assignment(2)), /INVALID_AI_OUTPUT/);
  assert.throws(() => validateGradingAiProposal({ schemaVersion: 'grading-proposal-v1', ...body }, assignment(2)), /INVALID_AI_OUTPUT/);
  assert.throws(() => validateGradingAiProposal({ schemaVersion: 'grading-proposal-v2', ...body }, assignment(2)), /INVALID_AI_OUTPUT/);
});

test('14b: sin rúbrica vale v2 sin niveles y las propuestas v1 anteriores siguen valiendo', () => {
  assert.deepEqual(proposalRubricMarks(validateGradingAiProposal({ schemaVersion: 'grading-proposal-v2', ...body, rubricMarks: [] }, assignment())), []);
  assert.deepEqual(proposalRubricMarks(validateGradingAiProposal({ schemaVersion: 'grading-proposal-v1', ...body }, assignment())), []);
  assert.throws(() => validateGradingAiProposal({ schemaVersion: 'grading-proposal-v2', ...body,
    rubricMarks: [{ criterionIndex: 0, level: 'ACHIEVED' }] }, assignment()), /INVALID_AI_OUTPUT/);
  assert.throws(() => validateGradingAiProposal({ schemaVersion: 'grading-proposal-v1', ...body, rubricMarks: [] }, assignment()), /INVALID_AI_OUTPUT/);
});

const snapshotInput = criteria => ({ epoch: '0', rubricSnapshot: 'Justificar', ...(criteria === undefined ? {} : { criteria }),
  activity: { id: activity, type: 'ASSIGNMENT', title: 'TP', instructions: 'Consigna', questions: [] },
  attempt: { id: attempt, attachments: [], practicalResponse: 'Respuesta' }, instructionFiles: [], grade: null });

test('14b: la instantánea lleva los criterios sólo si el pedido los congeló, y sin ellos su huella no cambia', () => {
  const rubric = [{ name: 'Argumento', description: 'Justifica', weight: 60 }, { name: 'Fuentes', description: 'Cita', weight: 40 }];
  const withCriteria = createGradingAiSnapshot(snapshotInput(rubric));
  assert.deepEqual(withCriteria.evidence.criteria, rubric.map((criterion, index) => ({ index, ...criterion })));
  assert.equal(withCriteria.spec.criteria, 2); assert.deepEqual(withCriteria.criteria, rubric);
  const before = createGradingAiSnapshot(snapshotInput(undefined));
  for (const empty of [null, []]) {
    const snapshot = createGradingAiSnapshot(snapshotInput(empty));
    assert.equal(snapshot.hash, before.hash); assert.equal(Object.hasOwn(snapshot.evidence, 'criteria'), false);
    assert.equal(Object.hasOwn(snapshot.spec, 'criteria'), false); assert.equal(snapshot.criteria, null);
  }
  assert.notEqual(withCriteria.hash, before.hash);
});

test('14b: el proveedor pide rubricMarks con los tres niveles y rechaza criterios mal formados', async () => {
  const { GeminiGradingAiProvider } = await import('../apps/api/src/modules/grading/assistance/infrastructure/grading-ai/provider.ts');
  const calls = [], output = { schemaVersion: 'grading-proposal-v2', ...body, rubricMarks: [{ criterionIndex: 0, level: 'IN_PROGRESS' }] };
  const client = { models: {
    countTokens: async params => { calls.push(['count', params]); return { totalTokens: 30 }; },
    generateContent: async params => { calls.push(['generate', params]); return { text: JSON.stringify(output), candidates: [{ finishReason: 'STOP' }],
      usageMetadata: { promptTokenCount: 30, candidatesTokenCount: 20 } }; } } };
  const provider = new GeminiGradingAiProvider(client, { model: 'gemini-synthetic', maxInputTokens: 1000, maxOutputTokens: 500, deadlineMs: 1000 });
  const evidence = { type: 'ASSIGNMENT', instructions: 'Consigna', rubric: '', criteria: [{ index: 0, name: 'Argumento', description: 'Justifica', weight: 100 }],
    questions: [], answers: [], files: [] };
  const request = { evidence, signal: new AbortController().signal };
  await provider.countGradingAiTokens(request);
  assert.deepEqual((await provider.generateGradingAi(request)).json, output);
  const config = calls.at(-1)[1].config;
  assert.deepEqual(config.responseJsonSchema.properties.schemaVersion.enum, ['grading-proposal-v2']);
  assert.ok(config.responseJsonSchema.required.includes('rubricMarks'));
  assert.deepEqual(config.responseJsonSchema.properties.rubricMarks.items.properties.level.enum, ['ACHIEVED', 'IN_PROGRESS', 'INITIAL']);
  assert.match(config.systemInstruction, /rubricMarks/u);
  assert.ok(JSON.stringify(calls.at(-1)[1].contents).includes('Argumento'));
  for (const criteria of [[], [{ index: 1, name: 'x', description: '', weight: 100 }], [{ index: 0, name: 'x', description: '', weight: 0 }],
    [{ index: 0, name: 'x', description: '', weight: 100, studentId: 'privado' }]])
    await assert.rejects(provider.countGradingAiTokens({ ...request, evidence: { ...evidence, criteria } }));
});

function applyFake({ frozen, current }) {
  const saved = [];
  const job = { id: '77777777-7777-4777-8777-777777777777', owner_id: teacher, classroom_id: room, activity_id: activity, attempt_id: attempt,
    epoch: 0n, state: 'READY', snapshot_hash: 'a'.repeat(64), proposal: null, error_code: null, apply_request_id: null, apply_input_hash: null };
  const context = { room: { revision: 2n, ai_grading_epoch: 0n, archived_at: null }, grade: null,
    activity: { id: activity, grading_mode: 'RUBRIC', evaluation_rubric: current } };
  const service = new GradingAiService({ ports: { gradingAiAvailable: true }, run: async (_r, _w, cb) => cb({}, { id: teacher }) },
    { gradingContext: async () => context, savePrivateGrading: async (_tx, _actor, _room, _context, fields) => { saved.push(fields); } },
    { bodyHash: () => 'hash', job: async () => [job], apply: async () => [{ id: job.id }], discard: async () => [],
      currentSnapshot: async () => ({ fingerprint: 'a'.repeat(64), snapshot: { spec: { type: 'ASSIGNMENT', questions: [], criteria: frozen.length },
        references: { questions: {} }, criteria: frozen } }),
      jobByRequest: async () => [], exhaustedMonthlyBudget: async () => null, request: async () => [] });
  const proposal = { schemaVersion: 'grading-proposal-v2', ...body,
    rubricMarks: frozen.map((_criterion, criterionIndex) => ({ criterionIndex, level: criterionIndex ? 'INITIAL' : 'ACHIEVED' })) };
  return { saved, apply: () => service.applyGradingAi({}, room, attempt, job.id,
    { requestId: crypto.randomUUID(), revision: '2', snapshotHash: 'a'.repeat(64), proposal }) };
}

test('14b: usar la propuesta guarda los niveles como rubricMarks, y una rúbrica cambiada es un conflicto', async () => {
  const rubric = [{ name: 'Argumento', description: 'Justifica', weight: 60 }, { name: 'Fuentes', description: 'Cita', weight: 40 }];
  const same = applyFake({ frozen: rubric, current: rubric.map(criterion => ({ ...criterion })) });
  assert.deepEqual(await same.apply(), { applied: true });
  assert.deepEqual(same.saved[0].rubricMarks, [{ criterionIndex: 0, score: '10' }, { criterionIndex: 1, score: '3' }]);
  assert.equal(same.saved[0].overallGrade, '8.00');
  const changed = applyFake({ frozen: rubric, current: [{ ...rubric[0], weight: 50 }, { ...rubric[1], weight: 50 }] });
  await assert.rejects(changed.apply(), /CONFLICT/); assert.equal(changed.saved.length, 0);
});
