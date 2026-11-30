import test from 'node:test';
import assert from 'node:assert/strict';
import { withAgendaDatabase } from './agenda-database-helpers.test.mjs';
import { staticSql, staticSqlReport } from '../scripts/static-sql.mjs';

// B5 (TASK-008 of odd/tasks/audit-closure.md): every static query of the API parses and resolves against the migrated
// schema. PREPARE checks tables, columns, functions and types without running the statement.
test('PostgreSQL: every static query of the API prepares against the migrated schema', { timeout: 300000 }, async () => {
  const queries = await staticSql();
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
  const affected = (await staticSql()).filter(({ sql }) => /\bfirst_name\b/u.test(sql) && /\busers\b/u.test(sql));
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

// D1 (TASK-009): the query calls whose text cannot be known statically are frozen at this number. Moving SQL into
// fragments must keep it static (scripts/static-sql.mjs evaluates the builders), so the number may only go down;
// lower it here when it does.
const DYNAMIC_QUERIES = 147;
test('static SQL: the number of queries the PREPARE check cannot see does not grow', async () => {
  const { dynamic } = await staticSqlReport();
  assert.ok(dynamic.length <= DYNAMIC_QUERIES, `${dynamic.length} dynamic queries, frozen at ${DYNAMIC_QUERIES}:\n${dynamic.map(at => `${at.file}:${at.line}`).join('\n')}`);
  assert.equal(dynamic.length, DYNAMIC_QUERIES, `dynamic queries went down to ${dynamic.length}: lower DYNAMIC_QUERIES`);
});
