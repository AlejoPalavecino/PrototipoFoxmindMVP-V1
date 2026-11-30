import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { withAgendaDatabase } from './agenda-database-helpers.test.mjs';
import { renderRowTypes, ROW_TYPES_FILE } from '../scripts/generate-row-types.mjs';

// B5 (TASK-008 of odd/tasks/audit-closure.md): the committed row types are exactly what the migrations produce.
test('PostgreSQL: generated row types match the migrated schema', { timeout: 180000 }, async () => {
  await withAgendaDatabase(async ({ pool }) => {
    const expected = await renderRowTypes(async (sql, ...values) => (await pool.query(sql, values)).rows);
    assert.equal(readFileSync(ROW_TYPES_FILE, 'utf8'), expected, 'run `node scripts/generate-row-types.mjs` after changing a migration');
  });
});
