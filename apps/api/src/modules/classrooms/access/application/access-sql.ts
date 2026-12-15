import { sql, type SqlFragment } from '../../../../../../../src/core/contracts/sql-fragment.ts';

/**
 * What "a teacher's classroom" means in SQL, owned by classrooms (D1 of the 2026-11-26 audit). Other modules build their
 * access checks from these fragments instead of comparing `teacher_id` themselves, so a change to that rule happens here.
 *
 * Every variant is explicit: the owner expression, whether an archived classroom still counts, and the row lock. None
 * has a default that changes meaning. The arguments are fragments (write them with the `sql` tag), never input: values
 * travel as `$n` parameters inside the owner or id fragment.
 *
 * scripts/static-sql.mjs evaluates these builders when their arguments are static, so the queries that use them stay
 * covered by tests/sql-prepare-database.test.mjs.
 */
export type ClassroomState = 'any' | 'active';
export type ClassroomLock = 'none' | 'FOR SHARE' | 'FOR UPDATE';

const active = (room: SqlFragment, state: ClassroomState): SqlFragment =>
  state === 'active' ? sql` AND ${room}.archived_at IS NULL` : sql``;
const locked = (lock: ClassroomLock): SqlFragment =>
  lock === 'FOR SHARE' ? sql` FOR SHARE` : lock === 'FOR UPDATE' ? sql` FOR UPDATE` : sql``;

/** `room.teacher_id=owner`, and `room.archived_at IS NULL` when the classroom must be active. */
export function taughtBy(room: SqlFragment, owner: SqlFragment, state: ClassroomState): SqlFragment {
  return sql`${room}.teacher_id=${owner}${active(room, state)}`;
}

/** `EXISTS (SELECT 1 FROM classrooms room WHERE room.id=classroom AND <taughtBy>)`. */
export function taughtClassroomExists(room: SqlFragment, classroom: SqlFragment, owner: SqlFragment, state: ClassroomState): SqlFragment {
  return sql`EXISTS (SELECT 1 FROM classrooms ${room} WHERE ${room}.id=${classroom} AND ${taughtBy(room, owner, state)})`;
}

/** `SELECT columns FROM classrooms WHERE id=classroom AND teacher_id=owner [AND archived_at IS NULL] [lock]`. */
export function taughtClassroomRow(columns: SqlFragment, classroom: SqlFragment, owner: SqlFragment, state: ClassroomState,
  lock: ClassroomLock): SqlFragment {
  return sql`SELECT ${columns} FROM classrooms WHERE id=${classroom} AND teacher_id=${owner}${state === 'active' ? sql` AND archived_at IS NULL` : sql``}${locked(lock)}`;
}

/** `room.teacher_id`: the classroom's teacher, for joins, projections and comparisons other than ownership. */
export function teacherOf(room: SqlFragment): SqlFragment {
  return sql`${room}.teacher_id`;
}

/*
 * What "a student currently in a classroom" means in SQL (ND1 of the 2026-12-13 audit): an enrollment with a membership
 * period that has not ended. Same rules as the teacher fragments above: explicit aliases, fragments only.
 */

/** `JOIN membership_periods period ON period.enrollment_id=enrollment.id AND period.ended_at IS NULL`. */
export function currentPeriodJoin(period: SqlFragment, enrollment: SqlFragment): SqlFragment {
  return sql`JOIN membership_periods ${period} ON ${period}.enrollment_id=${enrollment}.id AND ${period}.ended_at IS NULL`;
}

/** `EXISTS(SELECT 1 FROM membership_periods period WHERE period.enrollment_id=enrollment.id AND period.ended_at IS NULL)`. */
export function currentEnrollment(period: SqlFragment, enrollment: SqlFragment): SqlFragment {
  return sql`EXISTS(SELECT 1 FROM membership_periods ${period} WHERE ${period}.enrollment_id=${enrollment}.id AND ${period}.ended_at IS NULL)`;
}

/** `EXISTS(SELECT 1 FROM enrollments e JOIN <current period m> WHERE e.classroom_id=classroom AND e.student_id=student)`. */
export function studiedClassroomExists(enrollment: SqlFragment, period: SqlFragment, classroom: SqlFragment, student: SqlFragment): SqlFragment {
  return sql`EXISTS(SELECT 1 FROM enrollments ${enrollment} ${currentPeriodJoin(period, enrollment)} WHERE ${enrollment}.classroom_id=${classroom} AND ${enrollment}.student_id=${student})`;
}
