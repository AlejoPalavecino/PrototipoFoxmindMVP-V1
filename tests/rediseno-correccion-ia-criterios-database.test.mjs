import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { withGradingFixture } from './p8-grading-helpers.mjs';
import { GradingAiRuntime } from '../apps/api/src/modules/grading/assistance/infrastructure/grading-ai/runtime.ts';

// Corte 14b (D-C1, AT-13): con rúbrica, el pedido congela los criterios, el proveedor los recibe y usar
// la propuesta guarda un nivel por criterio como 10, 6,5 y 3, sin publicar. PostgreSQL efímero, IA sintética.
const configuration = { maxConcurrency: 2, deadlineMs: 30000, dailyActorRequests: 20, dailyGlobalRequests: 20,
  maxInputTokens: 10000, maxOutputTokens: 200, inputUsdPerMillion: 1, outputUsdPerMillion: 1, dailyBudgetUsd: 5 };
const reader = { read: async () => { throw new Error('fixture sin archivos'); } };
const rubric = [{ name: 'Argumento', description: 'Justifica cada paso', weight: 60 }, { name: 'Fuentes', description: 'Cita lo que usa', weight: 40 }];

test('con rúbrica Foxy propone un nivel por criterio y usarla guarda los niveles sin publicar', { timeout: 150000 }, async t => {
  await withGradingFixture(async f => {
    const { pool, database, service, room, T, S, create } = f;
    service.ports.gradingAiAvailable = true;
    const calls = [], provider = {
      countGradingAiTokens: async () => 30,
      generateGradingAi: async input => {
        calls.push(input.evidence);
        return { json: { schemaVersion: 'grading-proposal-v2', overallGrade: input.evidence.type === 'ASSIGNMENT' ? '8.00' : null,
          overallFeedback: 'Propuesta', questions: input.evidence.questions.map(q => ({ ref: q.ref, points: q.manual ? '1.00' : null, feedback: 'Bien' })),
          warnings: [], rubricMarks: (input.evidence.criteria ?? []).map(c => ({ criterionIndex: c.index, level: c.index === 0 ? 'ACHIEVED' : 'IN_PROGRESS' })) },
        inputTokens: 30, outputTokens: 20 };
      },
    };
    const runtime = new GradingAiRuntime({ database, configuration, provider, reader, instructionReader: reader });
    const request = async attempt => service.requestGradingAi(T, room, attempt,
      { requestId: randomUUID(), revision: (await service.getAttemptGrading(T, room, attempt)).revision });
    try {
      await t.test('con rúbrica', async () => {
        const activity = await create('ASSIGNMENT', { practicalResponse: 'Respuesta escrita', payload: { gradingMode: 'RUBRIC', evaluationRubric: rubric } });
        const requested = await request(activity.attempt);
        const frozen = (await pool.query('SELECT criteria_snapshot FROM grading_ai_jobs WHERE id=$1', [requested.id])).rows[0].criteria_snapshot;
        assert.deepEqual(frozen, rubric);
        assert.equal(await runtime.runOnce(), true);
        assert.deepEqual(calls.at(-1).criteria, rubric.map((criterion, index) => ({ index, ...criterion })));
        const view = await service.getGradingAi(T, room, activity.attempt);
        assert.equal(view.state, 'READY');
        assert.deepEqual(view.proposal.rubricMarks, [{ criterionIndex: 0, level: 'ACHIEVED' }, { criterionIndex: 1, level: 'IN_PROGRESS' }]);
        const before = await service.getAttemptGrading(T, room, activity.attempt);
        await service.applyGradingAi(T, room, activity.attempt, view.id,
          { requestId: randomUUID(), revision: before.revision, snapshotHash: view.snapshotHash, proposal: view.proposal });
        const saved = await service.getAttemptGrading(T, room, activity.attempt);
        assert.deepEqual(saved.grade.rubricMarks, [{ criterionIndex: 0, score: '10' }, { criterionIndex: 1, score: '6.5' }]);
        assert.equal(saved.grade.suggestedGrade, '8.60');
        assert.equal(saved.grade.isPublished, false);
        assert.equal((await service.getAttemptResult(S, room, activity.attempt)).status, 'pending');
      });
      await t.test('una propuesta sin un nivel por criterio no se acepta', async () => {
        const activity = await create('ASSIGNMENT', { practicalResponse: 'Otra respuesta', payload: { gradingMode: 'RUBRIC', evaluationRubric: rubric } });
        const requested = await request(activity.attempt);
        assert.equal(await runtime.runOnce(), true);
        const view = await service.getGradingAi(T, room, activity.attempt);
        const before = await service.getAttemptGrading(T, room, activity.attempt);
        const incomplete = { ...view.proposal, rubricMarks: view.proposal.rubricMarks.slice(0, 1) };
        await assert.rejects(service.applyGradingAi(T, room, activity.attempt, requested.id,
          { requestId: randomUUID(), revision: before.revision, snapshotHash: view.snapshotHash, proposal: incomplete }), { code: 'INVALID_INPUT' });
        const v1 = { schemaVersion: 'grading-proposal-v1', overallGrade: '8.00', overallFeedback: 'x', questions: [], warnings: [] };
        await assert.rejects(service.applyGradingAi(T, room, activity.attempt, requested.id,
          { requestId: randomUUID(), revision: before.revision, snapshotHash: view.snapshotHash, proposal: v1 }), { code: 'INVALID_INPUT' });
        assert.deepEqual((await service.getAttemptGrading(T, room, activity.attempt)).grade.rubricMarks, []);
      });
      await t.test('con nota no hay criterios ni niveles', async () => {
        const activity = await create('ASSIGNMENT', { practicalResponse: 'Respuesta con nota' });
        const requested = await request(activity.attempt);
        assert.equal((await pool.query('SELECT criteria_snapshot FROM grading_ai_jobs WHERE id=$1', [requested.id])).rows[0].criteria_snapshot, null);
        assert.equal(await runtime.runOnce(), true);
        assert.equal(Object.hasOwn(calls.at(-1), 'criteria'), false);
        const view = await service.getGradingAi(T, room, activity.attempt);
        assert.deepEqual(view.proposal.rubricMarks, []);
        const before = await service.getAttemptGrading(T, room, activity.attempt);
        await service.applyGradingAi(T, room, activity.attempt, view.id,
          { requestId: randomUUID(), revision: before.revision, snapshotHash: view.snapshotHash, proposal: view.proposal });
        assert.equal((await service.getAttemptGrading(T, room, activity.attempt)).grade.overallFeedback, 'Propuesta');
      });
    } finally { await runtime.onModuleDestroy(); }
  });
});
