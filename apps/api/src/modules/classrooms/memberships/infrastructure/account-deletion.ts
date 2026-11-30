import type { SqlTransaction } from '../../../../../../../src/core/contracts/sql.ts';

/**
 * Classroom side of an account deletion request (S8, C), decided 2026-11-30. Runs in the identity request transaction,
 * under the user lock and before the grace period starts. A teacher with an active classroom that still has members
 * is blocked until they archive it; the empty active ones are archived here, so nobody can join during the grace.
 * Cancelling the request leaves them archived; the teacher can reactivate them. Students need nothing at request time:
 * their memberships end when the purge runs.
 */
export async function prepareClassroomsForAccountDeletion(tx: SqlTransaction, user: { readonly id: string; readonly accountRole: string }): Promise<'READY' | 'BLOCKED'> {
  if (user.accountRole !== 'teacher') return 'READY';
  const rooms = await tx.query<{ id: string; archived_at: Date | null }>(
    'SELECT id,archived_at FROM classrooms WHERE teacher_id=$1::uuid ORDER BY id FOR UPDATE', user.id);
  const active = rooms.filter(room => !room.archived_at).map(room => room.id);
  if (!active.length) return 'READY';
  const occupied = await tx.query('SELECT 1 FROM membership_periods WHERE classroom_id = ANY($1::uuid[]) AND ended_at IS NULL LIMIT 1', active);
  if (occupied.length) return 'BLOCKED';
  await tx.query(`UPDATE classrooms SET archived_at=clock_timestamp(),revision=revision+1,updated_at=clock_timestamp()
    WHERE id = ANY($1::uuid[]) AND archived_at IS NULL`, active);
  return 'READY';
}
