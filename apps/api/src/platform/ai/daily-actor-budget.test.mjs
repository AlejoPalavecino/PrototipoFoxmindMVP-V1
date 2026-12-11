import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { reserveAiTextBudget } from './text-budget.ts';
import { readAiConfiguration } from './configuration.ts';

// Amount per reservation: ceil(11 * 0.1) + ceil(100 * 0.02) = 2 + 2 = 4 microusd.
const base = { maxOutputTokens: 100, inputUsdPerMillion: 0.1, outputUsdPerMillion: 0.02, dailyBudgetUsd: 0.1, dailyGlobalRequests: 10 };
function fake(ownerId, { globalUsed = 0n, actorUsed = 0n } = {}) {
  const day = new Date('2026-10-31T00:00:00.000Z'), usage = new Map([['global', globalUsed], [ownerId, actorUsed]]);
  return { async query(sql, ...args) {
    if (/pg_advisory_xact_lock\(78123001,hashtext/u.test(sql)) return [{}];
    if (sql.includes('pg_advisory_xact_lock(78123003') || sql.includes('WITH expired AS')) return [];
    if (sql.includes('FROM period, users')) return [{ month: '2026-10-01', observed_at: day, budget: 5_000_000 }];
    if (sql.includes('GROUP BY capability')) return [];
    if (sql.includes('WITH reserved AS')) return [{ id: 1n }];
    if (/SELECT dispatch_count,execution_profile FROM /u.test(sql)) return [{ dispatch_count: 0, execution_profile: null }];
    if (/INSERT INTO ai_usage_daily/u.test(sql)) return [{}];
    if (/SELECT request_count,/u.test(sql)) return [{ request_count: 0, total: String(usage.get(args[0])) }];
    return [{}];
  } };
}
const attempt = (tx, ownerId, config) => reserveAiTextBudget(tx, { id: randomUUID(), owner_id: ownerId }, 11, config);

function counting(ownerId, requests) {
  const tx = fake(ownerId), query = tx.query;
  tx.query = async (sql, ...args) => /SELECT request_count,/u.test(sql)
    ? [{ request_count: requests.get(args[0]) ?? 0, total: '0' }] : query(sql, ...args);
  return tx;
}

test('AR-7 an owner far above any personal share is admitted while the global scope has room', async () => {
  const owner = randomUUID();
  // Global 0.1 USD = 100000 microusd; the owner has used almost all of it alone, and the reservation costs 4.
  assert.equal(await attempt(fake(owner, { actorUsed: 99_990n, globalUsed: 99_990n }), owner, base), true);
  const big = { ...base, maxOutputTokens: 2_000_000 }; // 40002 microusd, well above one tenth of the global cap
  assert.equal(await attempt(fake(owner, { actorUsed: 50_000n, globalUsed: 50_000n }), owner, big), true);
});

test('AR-7 the per-owner request count no longer limits; the global request cap still does', async () => {
  const owner = randomUUID();
  assert.equal(await attempt(counting(owner, new Map([[owner, 1_000]])), owner, base), true);
  await assert.rejects(attempt(counting(owner, new Map([['global', 10]])), owner, base), { code: 'AI_GLOBAL_DAILY_BUDGET_EXCEEDED' });
});

test('AR-7 the global daily cap keeps its own error code', async () => {
  const owner = randomUUID();
  await assert.rejects(attempt(fake(owner, { globalUsed: 99_997n }), owner, base), { code: 'AI_GLOBAL_DAILY_BUDGET_EXCEEDED' });
  const huge = { ...base, maxOutputTokens: 6_000_000 }; // 120002 microusd, above the global cap
  await assert.rejects(attempt(fake(owner), owner, huge), { code: 'AI_GLOBAL_DAILY_BUDGET_EXCEEDED' });
});

test('AR-7 the per-person variables are no longer required nor read', () => {
  const env = { AI_ENABLED: 'true', AI_BACKEND: 'gemini-developer', AI_MODEL: 'synthetic', AI_API_KEY: 'synthetic-key',
    AI_DAILY_GLOBAL_REQUESTS: '10', AI_MAX_INPUT_TOKENS: '1000', AI_MAX_OUTPUT_TOKENS: '100',
    AI_DAILY_BUDGET_USD: '2', AI_INPUT_USD_PER_MILLION: '1', AI_OUTPUT_USD_PER_MILLION: '2', AI_DEADLINE_MS: '1000',
    AI_MAX_CONCURRENCY: '1', AI_MAX_DISPATCHES: '1', AI_MAX_JOB_AGE_MS: '60000' };
  const plain = readAiConfiguration({ ...env });
  assert.equal(plain.dailyGlobalRequests, 10);
  assert.equal('dailyActorRequests' in plain || 'dailyActorBudgetUsd' in plain, false);
  // A local .env written before AR-7 still starts, even with values that used to be invalid.
  const legacy = readAiConfiguration({ ...env, AI_DAILY_ACTOR_REQUESTS: '5', AI_DAILY_ACTOR_BUDGET_USD: '9' });
  assert.equal('dailyActorRequests' in legacy || 'dailyActorBudgetUsd' in legacy, false);
});

test('daily AI quota days are Buenos Aires calendar days, like the monthly quota (B11)', async () => {
  const owner = randomUUID(), calls = [], tx = fake(owner), query = tx.query;
  tx.query = async (sql, ...args) => { calls.push(sql); return query(sql, ...args); };
  assert.equal(await attempt(tx, owner, base), true);
  const dayed = calls.filter(sql => /ai_usage_daily|usage_day=|operational_day/u.test(sql) && /transaction_timestamp\(\)/u.test(sql));
  assert.ok(dayed.length >= 4, `expected day-bucketed statements, got ${dayed.length}`);
  for (const sql of dayed) {
    assert.doesNotMatch(sql, /AT TIME ZONE 'UTC'/u);
    assert.match(sql, /AT TIME ZONE 'America\/Argentina\/Buenos_Aires'\)::date/u);
  }
});
