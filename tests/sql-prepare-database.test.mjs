import test from 'node:test';
import assert from 'node:assert/strict';
import { withAgendaDatabase } from './agenda-database-helpers.test.mjs';
import { staticSql } from '../scripts/static-sql.mjs';

// B5 (TASK-008 of odd/tasks/audit-closure.md): every static query of the API parses and resolves against the migrated
// schema. PREPARE checks tables, columns, functions and types without running the statement.
test('PostgreSQL: every static query of the API prepares against the migrated schema', { timeout: 300000 }, async () => {
  const queries = staticSql();
  assert.ok(queries.length > 100, `found ${queries.length} static queries`);
  await withAgendaDatabase(async ({ pool }) => {
    const client = await pool.connect(), failures = [];
    try {
      for (const [index, { file, line, sql }] of queries.entries()) {
        if (/^\s*(?:BEGIN|COMMIT|ROLLBACK|SAVEPOINT|RELEASE|SET\b|RESET\b)/iu.test(sql)) continue;
        const count = Math.max(0, ...[...sql.matchAll(/\$(\d+)/gu)].map(match => Number(match[1])));
        const types = count ? `(${Array(count).fill('unknown').join(',')})` : '';
        try { await client.query(`PREPARE static_${index}${types} AS ${sql}`); await client.query(`DEALLOCATE static_${index}`); }
        catch (error) { failures.push(`${file}:${line} ${error.message}`); }
      }
    } finally { client.release(); }
    assert.deepEqual(failures, []);
  });
});

test('PostgreSQL: a renamed column makes the queries that use it fail to prepare', { timeout: 300000 }, async () => {
  const affected = staticSql().filter(({ sql }) => /\bfirst_name\b/u.test(sql) && /\busers\b/u.test(sql));
  assert.ok(affected.length > 0);
  await withAgendaDatabase(async ({ pool }) => {
    await pool.query('ALTER TABLE users RENAME COLUMN first_name TO given_name');
    const client = await pool.connect();
    let failed = 0;
    try {
      for (const [index, { sql }] of affected.entries()) {
        const count = Math.max(0, ...[...sql.matchAll(/\$(\d+)/gu)].map(match => Number(match[1])));
        try { await client.query(`PREPARE renamed_${index}${count ? `(${Array(count).fill('unknown').join(',')})` : ''} AS ${sql}`); }
        catch (error) { if (/first_name/u.test(error.message)) failed++; }
      }
    } finally { client.release(); }
    assert.ok(failed > 0, `${failed} of ${affected.length} queries fail after the rename`);
  });
});
