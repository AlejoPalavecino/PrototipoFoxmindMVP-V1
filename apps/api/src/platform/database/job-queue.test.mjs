import test from 'node:test';
import assert from 'node:assert/strict';
import { claimNextJob, expiredLeases, extendLease, jobQueueTable } from './job-queue.ts';

test('job queue tables accept only plain identifiers and upper-case states, and fill the shared defaults', () => {
  const table = jobQueueTable({ table: 'activity_ai_generations' });
  assert.deepEqual({ ...table, order: [...table.order] }, { table: 'activity_ai_generations', id: 'id', state: 'state', queued: 'QUEUED',
    running: 'RUNNING', availableAt: 'next_attempt_at', leaseNonce: 'lease_nonce', leaseUntil: 'lease_until', updatedAt: 'updated_at', order: ['created_at', 'id'] });
  assert.equal(jobQueueTable({ table: 'mail_outbox', availableAt: null }).availableAt, null);
  assert.ok(Object.isFrozen(table));
  for (const input of [{ table: 'jobs; DROP TABLE users' }, { table: 'Jobs' }, { table: 'jobs', state: 'state"' }, { table: 'jobs', order: ['created_at desc'] },
    { table: 'jobs', order: [] }, { table: 'jobs', queued: "QUEUED' OR '1" }, { table: 'jobs', running: 'running' }, { table: 'x'.repeat(64) }])
    assert.throws(() => jobQueueTable(input), TypeError, JSON.stringify(input));
});

test('leases and recovery batches must be positive integers before any SQL runs', async () => {
  const table = jobQueueTable({ table: 'jobs' });
  const tx = { query: async () => assert.fail('no SQL for invalid input') };
  for (const leaseMs of [0, -1, 1.5, Number.NaN]) {
    await assert.rejects(claimNextJob(tx, table, { leaseMs }), TypeError);
    await assert.rejects(extendLease(tx, table, 'id', 'nonce', leaseMs), TypeError);
  }
  for (const limit of [0, 2.5]) await assert.rejects(expiredLeases(tx, table, limit), TypeError);
  // A lease computed from the candidate is validated too, before the update runs.
  const queries = [];
  const picking = { query: async sql => { queries.push(sql); return [{ id: 'job' }]; } };
  await assert.rejects(claimNextJob(picking, table, { leaseMs: () => 0 }), TypeError);
  assert.equal(queries.length, 1);
});
