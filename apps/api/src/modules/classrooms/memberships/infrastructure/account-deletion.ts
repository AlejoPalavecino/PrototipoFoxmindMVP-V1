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

/**
 * Classroom step of the erasure, when the grace ends. A teacher's classrooms stay (archived) with the anonymized
 * teacher; their unpublished drafts are deleted the usual logical way. A student's memberships end with the normal
 * leave reason, so they leave rosters, counts and recipients while the academic history stays. Invitations to the
 * address: pending ones are removed, answered ones keep their history under the anonymous address.
 */
export const classroomsErasureStep = {
  name: 'classrooms',
  async run(tx: SqlTransaction, account: { readonly id: string; readonly role: string; readonly email: string }): Promise<'DONE' | 'BLOCKED'> {
    if (account.role === 'teacher') {
      if (await prepareClassroomsForAccountDeletion(tx, { id: account.id, accountRole: 'teacher' }) === 'BLOCKED') return 'BLOCKED';
      await tx.query(`UPDATE classroom_drafts SET deleted_at=clock_timestamp(),updated_at=clock_timestamp()
        WHERE owner_id=$1::uuid AND deleted_at IS NULL AND published_classroom_id IS NULL`, account.id);
    }
    await tx.query(`UPDATE membership_periods m SET ended_at=greatest(clock_timestamp(),m.joined_at),end_reason='LEFT',ended_by_id=$1::uuid,
      updated_at=clock_timestamp() FROM enrollments e WHERE e.id=m.enrollment_id AND e.student_id=$1::uuid AND m.ended_at IS NULL`, account.id);
    // NB4: a batch receipt lists recipient addresses inside its envelope. Drop the recent receipts of every classroom that
    // invited this address; older ones already expired (7-day retention, shorter than the 14-day grace).
    await tx.query(`DELETE FROM classroom_invitation_batches b USING invitations i WHERE i.classroom_id=b.classroom_id
      AND i.recipient_email_normalized=$1`, account.email);
    await tx.query(`DELETE FROM invitations WHERE recipient_email_normalized=$1 AND accepted_at IS NULL AND declined_at IS NULL`, account.email);
    await tx.query(`UPDATE invitations SET recipient_email_normalized=$2 WHERE recipient_email_normalized=$1`, account.email, `eliminada+${account.id}@invalid`);
    return 'DONE';
  },
};
