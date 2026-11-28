import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { withP5Database } from '../scripts/p5-database.mjs';
import { claimNextJob, currentLease, expiredLeases, extendLease, jobQueueTable } from '../apps/api/src/platform/database/job-queue.ts';

// D4 (TASK-001): the shared queue primitive against a synthetic table in an owned database, with real
// concurrency. No queue uses it yet.
const table = jobQueueTable({ table: 'synthetic_jobs' });

async function inTransaction(pool, work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work({ query: async (sql, ...values) => (await client.query(sql, values)).rows }, client);
    await client.query('COMMIT');
    return result;
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}

test('the queue primitive claims, fences, extends and recovers jobs on a real database', { timeout: 120000 }, async () => {
  await withP5Database(async ({ pool }) => {
    await pool.query(`CREATE TABLE synthetic_jobs (id uuid PRIMARY KEY, owner text NOT NULL, state text NOT NULL,
      next_attempt_at timestamptz NOT NULL DEFAULT clock_timestamp(), lease_nonce uuid, lease_until timestamptz,
      created_at timestamptz NOT NULL, updated_at timestamptz NOT NULL DEFAULT clock_timestamp())`);
    const ids = Array.from({ length: 4 }, () => randomUUID());
    for (const [index, id] of ids.entries()) {
      await pool.query(`INSERT INTO synthetic_jobs(id,owner,state,created_at) VALUES($1,$2,'QUEUED',
        '2026-01-01T00:00:00Z'::timestamptz + $3::int*interval '1 second')`, [id, index === 2 ? 'other' : 'owner', index]);
    }
    const future = randomUUID();
    await pool.query(`INSERT INTO synthetic_jobs(id,owner,state,created_at,next_attempt_at)
      VALUES($1,'owner','QUEUED','2025-01-01T00:00:00Z',clock_timestamp()+interval '1 hour')`, [future]);

    // Oldest first, and a job held by an open transaction is skipped, not waited for.
    let release;
    const held = new Promise(resolve => { release = resolve; });
    let first;
    const holder = inTransaction(pool, async tx => { first = await claimNextJob(tx, table, { leaseMs: 60_000 }); await held; });
    while (!first) await new Promise(resolve => setTimeout(resolve, 10));
    assert.equal(first.id, ids[0]); assert.equal(first.state, 'RUNNING');
    const second = await inTransaction(pool, tx => claimNextJob(tx, table, { leaseMs: 60_000 }));
    assert.equal(second.id, ids[1]); assert.notEqual(second.lease_nonce, first.lease_nonce);
    release(); await holder;

    // Extra eligibility with its own parameters; a job not yet available is never claimed.
    const others = await inTransaction(pool, tx => claimNextJob(tx, table, { leaseMs: 60_000, where: 'q.owner=$1', params: ['other'] }));
    assert.equal(others.id, ids[2]);
    // The lease can follow the chosen row (as the AI queues do with each job's deadline).
    const seen = [];
    const last = await inTransaction(pool, tx => claimNextJob(tx, table, { leaseMs: row => { seen.push(row.id); return 90_000; } }));
    assert.equal(last.id, ids[3]); assert.deepEqual(seen, [ids[3]]);
    const [{ seconds }] = (await pool.query(`SELECT round(extract(epoch FROM lease_until-updated_at))::int AS seconds FROM synthetic_jobs WHERE id=$1`, [last.id])).rows;
    assert.equal(seconds, 90);
    assert.equal(await inTransaction(pool, tx => claimNextJob(tx, table, { leaseMs: 60_000 })), null);

    // The lease fences writes: only its holder, only while running and unexpired.
    assert.equal((await inTransaction(pool, tx => currentLease(tx, table, first.id, first.lease_nonce))).id, first.id);
    assert.equal(await inTransaction(pool, tx => currentLease(tx, table, first.id, randomUUID())), null);
    assert.equal(await inTransaction(pool, tx => currentLease(tx, table, first.id, null)), null);
    const extra = await inTransaction(pool, tx => currentLease(tx, table, first.id, first.lease_nonce,
      { lock: false, columns: "$3::text AS marker", params: ['seen'] }));
    assert.equal(extra.marker, 'seen');
    assert.equal(await inTransaction(pool, tx => extendLease(tx, table, first.id, first.lease_nonce, 120_000)), true);
    assert.equal(await inTransaction(pool, tx => extendLease(tx, table, first.id, randomUUID(), 120_000)), false);

    // An expired lease no longer fences, cannot be extended, and is offered for recovery oldest expiry first.
    await pool.query(`UPDATE synthetic_jobs SET lease_until=clock_timestamp()-interval '1 minute' WHERE id=$1`, [second.id]);
    await pool.query(`UPDATE synthetic_jobs SET lease_until=clock_timestamp()-interval '2 minutes' WHERE id=$1`, [last.id]);
    assert.equal(await inTransaction(pool, tx => currentLease(tx, table, second.id, second.lease_nonce)), null);
    assert.equal(await inTransaction(pool, tx => extendLease(tx, table, second.id, second.lease_nonce, 60_000)), false);
    const expired = await inTransaction(pool, tx => expiredLeases(tx, table, 10, 'id,owner'));
    assert.deepEqual(expired.map(row => row.id), [last.id, second.id]);
    assert.deepEqual(Object.keys(expired[0]).sort(), ['id', 'owner']);
    assert.deepEqual((await inTransaction(pool, tx => expiredLeases(tx, table, 1))).map(row => row.id), [last.id]);

    // Two recoverers never take the same expired job.
    let stop;
    const blocking = new Promise(resolve => { stop = resolve; });
    let taken;
    const recoverer = inTransaction(pool, async tx => { taken = await expiredLeases(tx, table, 1); await blocking; });
    while (!taken) await new Promise(resolve => setTimeout(resolve, 10));
    const rest = await inTransaction(pool, tx => expiredLeases(tx, table, 10));
    stop(); await recoverer;
    assert.deepEqual(taken.map(row => row.id), [last.id]);
    assert.deepEqual(rest.map(row => row.id), [second.id]);
  });
});
