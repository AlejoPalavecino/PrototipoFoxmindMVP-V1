import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sql } from '../src/core/contracts/sql-fragment.ts';
import { isClassroomTeacher, taughtBy, taughtClassroomExists, taughtClassroomRow, teacherOf } from '../apps/api/src/modules/classrooms/public.ts';

// D1 of the 2026-11-26 audit (TASK-009 of odd/tasks/audit-closure.md): what "a teacher's classroom" means in SQL is
// owned by classrooms. Other modules build their checks from its fragments instead of naming `teacher_id`. The count
// left in each module is frozen and only goes down; lower it here as each module is converted.
const BASELINE = {
  // What is left reads the classroom's teacher as a value (a row type, a notification recipient, the owner of a job)
  // rather than deciding access with it.
  activities: 3, communication: 5,
  // The teacher's classrooms listed with a lock chosen at run time (`teacher-support-repository`) and the owner of a
  // grading job read back as a value.
  grading: 3,
  // The notification fan-out of an attempt is pinned by the source-text hash of
  // participation/attempts/application/repository-contracts.test.mjs; it moves when D10 retires that hash.
  participation: 2,
  // classrooms already depends on files (custody ports and errors), so files cannot import classrooms' public surface
  // without a module cycle; its 7 stay until that dependency is inverted.
  files: 7,
  // Foxy's rest read `teacher_id` back and compare it in code, together with the archived state and a second
  // classroom, so turning them into a predicate changes the query's shape (publication scopes, confirmation,
  // completion, file allocation, visual recovery and the batch lock of visual publication).
  foxy: 18,
};

const MODULES = 'apps/api/src/modules';
function sources(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.[cm]?tsx?$/u.test(entry.name) && !/\.test\./u.test(entry.name) ? [path] : [];
  });
}

test('modules other than classrooms do not name teacher_id beyond their frozen count', () => {
  const counts = {};
  for (const module of readdirSync(MODULES)) {
    if (module === 'classrooms') continue;
    const count = sources(join(MODULES, module)).reduce((total, path) => total + (readFileSync(path, 'utf8').match(/\bteacher_id\b/gu)?.length ?? 0), 0);
    if (count) counts[module] = count;
  }
  for (const [module, count] of Object.entries(counts))
    assert.ok(count <= (BASELINE[module] ?? 0), `${module} names teacher_id ${count} times (frozen at ${BASELINE[module] ?? 0}); use the classrooms access fragments`);
  assert.deepEqual(counts, BASELINE, 'a module went down: lower its frozen count');
});

test('the classroom access fragments keep their exact SQL', () => {
  assert.equal(taughtBy(sql`a`, sql`p.owner_id`, 'any'), 'a.teacher_id=p.owner_id');
  assert.equal(taughtBy(sql`r`, sql`$2::uuid`, 'active'), 'r.teacher_id=$2::uuid AND r.archived_at IS NULL');
  assert.equal(taughtClassroomExists(sql`r`, sql`c.classroom_id`, sql`c.owner_id`, 'active'),
    'EXISTS (SELECT 1 FROM classrooms r WHERE r.id=c.classroom_id AND r.teacher_id=c.owner_id AND r.archived_at IS NULL)');
  assert.equal(taughtClassroomRow(sql`id`, sql`$1::uuid`, sql`$2::uuid`, 'any', 'none'),
    'SELECT id FROM classrooms WHERE id=$1::uuid AND teacher_id=$2::uuid');
  assert.equal(teacherOf(sql`c`), 'c.teacher_id');
  assert.equal(isClassroomTeacher({ teacher_id: 'a' }, 'a'), true);
  assert.equal(isClassroomTeacher({ teacher_id: 'a' }, 'b'), false);
  assert.equal(taughtClassroomRow(sql`revision,archived_at`, sql`$1::uuid`, sql`$2::uuid`, 'active', 'FOR UPDATE'),
    'SELECT revision,archived_at FROM classrooms WHERE id=$1::uuid AND teacher_id=$2::uuid AND archived_at IS NULL FOR UPDATE');
});
