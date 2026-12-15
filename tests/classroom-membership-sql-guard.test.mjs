import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sql } from '../src/core/contracts/sql-fragment.ts';
import { currentEnrollment, currentPeriodJoin, studiedClassroomExists } from '../apps/api/src/modules/classrooms/public.ts';

// ND1 of the 2026-12-13 audit: what "a student currently in a classroom" means in SQL is owned by classrooms, as D1 did
// for the teacher. Other modules build their checks from its fragments instead of naming `membership_periods`. The count
// left in each module is frozen and only goes down; lower it here as each module is converted.
const BASELINE = {
  // classrooms already depends on files (custody ports and errors), so files cannot import classrooms' public surface
  // without a module cycle; its 2 stay until that dependency is inverted.
  files: 2,
  // A pending invitation is hidden from someone who was a member when it was issued (`ended_at>=issued_at`), and the
  // joined-members notice reads the period itself: neither is "currently enrolled".
  home: 2,
  // The eligibility count of every period of an enrollment, the member lock that also locks the period row, and the
  // period read back by enrollment id for a student activity.
  participation: 3,
  // Shared progress and strategies: the read joins the period recorded on the share by its id; the write looks up the
  // current period together with its classroom and locks it (FOR SHARE OF c,p) to record it on the share.
  study: 4,
};

const MODULES = 'apps/api/src/modules';
function sources(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.[cm]?tsx?$/u.test(entry.name) && !/\.test\./u.test(entry.name) ? [path] : [];
  });
}

test('modules other than classrooms do not name membership_periods beyond their frozen count', () => {
  const counts = {};
  for (const module of readdirSync(MODULES)) {
    if (module === 'classrooms') continue;
    const count = sources(join(MODULES, module)).reduce((total, path) => total + (readFileSync(path, 'utf8').match(/\bmembership_periods\b/gu)?.length ?? 0), 0);
    if (count) counts[module] = count;
  }
  for (const [module, count] of Object.entries(counts))
    assert.ok(count <= (BASELINE[module] ?? 0), `${module} names membership_periods ${count} times (frozen at ${BASELINE[module] ?? 0}); use the classrooms membership fragments`);
  assert.deepEqual(counts, BASELINE, 'a module went down: lower its frozen count');
});

test('the classroom membership fragments keep their exact SQL', () => {
  assert.equal(currentPeriodJoin(sql`m`, sql`e`), 'JOIN membership_periods m ON m.enrollment_id=e.id AND m.ended_at IS NULL');
  assert.equal(currentEnrollment(sql`p`, sql`e`), 'EXISTS(SELECT 1 FROM membership_periods p WHERE p.enrollment_id=e.id AND p.ended_at IS NULL)');
  assert.equal(studiedClassroomExists(sql`e`, sql`m`, sql`c.id`, sql`$1::uuid`),
    'EXISTS(SELECT 1 FROM enrollments e JOIN membership_periods m ON m.enrollment_id=e.id AND m.ended_at IS NULL WHERE e.classroom_id=c.id AND e.student_id=$1::uuid)');
});
