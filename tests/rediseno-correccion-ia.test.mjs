import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GradingAiService } from '../apps/api/src/modules/grading/assistance/application/grading-ai/service.ts';

// Corte 14a (AU-1, AT-16): «Corregir con Foxy» a pedido, una propuesta vigente por entrega.
const room = '11111111-1111-4111-8111-111111111111', attempt = '22222222-2222-4222-8222-222222222222';
const activity = '33333333-3333-4333-8333-333333333333', teacher = '44444444-4444-4444-8444-444444444444';
const request = id => ({ requestId: id ?? crypto.randomUUID(), revision: '2' });

function fake({ available = true, budget = true, published = false, mode = 'GRADED', jobs = [], epoch = 0n } = {}) {
  const inserted = [];
  const context = { room: { revision: 2n, ai_grading_epoch: epoch, archived_at: null }, activity: { id: activity, grading_mode: mode },
    grade: published ? { is_published: true } : null };
  const repository = {
    bodyHash: () => 'hash', currentSnapshot: async () => ({}), apply: async () => [], discard: async () => [],
    job: async () => jobs.slice(-1),
    jobByRequest: async (_tx, input) => jobs.filter(job => job.request_id === input.requestId && job.owner_id === input.ownerId),
    hasMonthlyBudget: async () => budget,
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

test('sin saldo mensual no se crea el trabajo y se informa el motivo', async () => {
  const f = fake({ budget: false });
  assert.deepEqual(await f.service.requestGradingAi({}, room, attempt, request()),
    { id: null, state: 'FAILED', snapshotHash: null, proposal: null, error: 'AI_MONTHLY_BUDGET_EXCEEDED' });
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
