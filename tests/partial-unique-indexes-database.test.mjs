import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { withAgendaDatabase } from './agenda-database-helpers.test.mjs';

// B8 of the 2026-11-26 audit (TASK-006 of odd/tasks/audit-closure.md): Prisma does not model partial unique indexes,
// so they live only in SQL migrations. This reviewed list is the single place that names them; prisma/schema.prisma
// points here. A new one, or a changed predicate, must be reviewed and added.
const REVIEWED = {
  attempts_one_draft: ['attempts', `(status = 'DRAFT'::"AttemptStatus")`],
  classroom_codes_one_live: ['classroom_codes', '(revoked_at IS NULL)'],
  foxy_publications_visual_editorial_unique: ['foxy_publications', `((source_kind = 'VISUAL'::text) AND (source_editorial_revision IS NOT NULL) AND (state <> 'DISCARDED'::text))`],
  foxy_turns_one_active: ['foxy_turns', `(state = ANY (ARRAY['QUEUED'::text, 'RUNNING'::text]))`],
  grading_ai_jobs_auto_attempt_unique: ['grading_ai_jobs', `(origin = 'AUTO'::text)`],
  invitations_one_pending: ['invitations', '((accepted_at IS NULL) AND (revoked_at IS NULL) AND (declined_at IS NULL))'],
  membership_periods_one_open: ['membership_periods', '(ended_at IS NULL)'],
  topics_one_next: ['topics', `(status = 'NEXT'::"TopicStatus")`],
  wall_posts_one_pinned: ['wall_posts', '(pinned_at IS NOT NULL)'],
};

test('PostgreSQL: partial unique indexes match the reviewed list (B8)', { timeout: 120000 }, async () => {
  await withAgendaDatabase(async ({ pool }) => {
    const { rows } = await pool.query(`SELECT c.relname AS index,t.relname AS table,pg_get_expr(i.indpred,i.indrelid) AS predicate
      FROM pg_index i JOIN pg_class c ON c.oid=i.indexrelid JOIN pg_class t ON t.oid=i.indrelid JOIN pg_namespace n ON n.oid=t.relnamespace
      WHERE n.nspname='public' AND i.indisunique AND i.indpred IS NOT NULL ORDER BY 1`);
    assert.deepEqual(Object.fromEntries(rows.map(row => [row.index, [row.table, row.predicate]])), REVIEWED);
  });
});

test('the Prisma schema points readers to the reviewed list', () => {
  const schema = readFileSync('prisma/schema.prisma', 'utf8');
  assert.match(schema, /tests\/partial-unique-indexes-database\.test\.mjs/u);
  for (const name of Object.keys(REVIEWED)) assert.match(schema, new RegExp(`\\b${name}\\b`, 'u'), name);
});
