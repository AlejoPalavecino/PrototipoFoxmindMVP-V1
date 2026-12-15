// NS2 of the 2026-12-13 audit: an expired reservation stays at FoxMind's expense (the user keeps the balance), so the daily
// integrity check records how much expired in the last 24 hours for the operator to see.
import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { withAgendaDatabase } from './agenda-database-helpers.test.mjs';
import { readAiMonthlyBudget, reserveAiMonthlyBudget, sweepAiMonthlyBudget } from '../apps/api/src/platform/ai/monthly-budget.ts';
import { runMonthlyIntegrityAudit } from '../apps/api/src/platform/ai/monthly-audit.ts';

test('PostgreSQL: NS2 the daily integrity check records the platform exposure of expired reservations', { timeout: 90000 }, async () => {
  await withAgendaDatabase(async ({ pool }) => {
    async function transaction(operation) {
      const client = await pool.connect();
      await client.query('BEGIN');
      try {
        const result = await operation({ async query(sql, ...parameters) { return (await client.query(sql, parameters)).rows; } });
        await client.query('COMMIT');
        return result;
      } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
    }
    const owner = randomUUID();
    await pool.query(`INSERT INTO users(id,updated_at,email,email_normalized,first_name,last_name,password_hash,email_verified_at,account_role)
      VALUES($1,now(),$2,$2,'Synthetic','AI','no-login',now(),'student')`, [owner, `${owner}@example.invalid`]);
    const jobs = [randomUUID(), randomUUID(), randomUUID()];
    for (const [index, jobId] of jobs.entries()) {
      assert.equal(await transaction(tx => reserveAiMonthlyBudget(tx, { ownerId: owner, namespace: 'study_ai_dispatches', jobId },
        BigInt(100_000 * (index + 1)), { capability: 'study', provider: 'gemini', model: 'synthetic',
          pricing: { inputUsdPerMillion: 0.25, outputUsdPerMillion: 1.5 } })), true);
    }
    // Two of three reservations reach their 24-hour expiry; the third stays open.
    await pool.query(`UPDATE ai_monthly_reservations SET reserved_at=statement_timestamp()-interval '25 hours',
      expires_at=statement_timestamp()-interval '1 hour' WHERE job_id = ANY($1::uuid[])`, [jobs.slice(0, 2)]);
    await transaction(tx => sweepAiMonthlyBudget(tx, null));
    const balance = await transaction(tx => readAiMonthlyBudget(tx, owner));
    assert.equal(balance.remainingMicrousd, 3_000_000 - 300_000, 'the user keeps the expired balance; only the open one is held');

    const check = await transaction(runMonthlyIntegrityAudit);
    assert.equal(check.discrepancies, 0);
    assert.equal(check.expired_operations, 2);
    assert.equal(BigInt(check.expired_exposure_microusd), 300_000n);
    const [stored] = (await pool.query(`SELECT expired_operations,expired_exposure_microusd::text AS exposure
      FROM ai_monthly_integrity_checks`)).rows;
    assert.deepEqual(stored, { expired_operations: 2, exposure: '300000' });
    assert.equal(await transaction(runMonthlyIntegrityAudit), null, 'one check per UTC day');
  });
});
