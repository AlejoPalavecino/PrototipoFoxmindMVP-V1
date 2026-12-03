import type { SqlTransaction } from '../../../../../../../src/core/contracts/sql.ts';

/**
 * Study step of the account erasure (S8, C). Study is personal space: folders are deleted the usual logical way and
 * their state is reduced to the minimal valid document, review sessions and finished AI dispatches go, and strategies
 * shared with teachers stop being shared. Upload and image bytes are removed afterwards by the study cleaner.
 */
export const studyErasureStep = {
  name: 'study',
  async run(tx: SqlTransaction, account: { readonly id: string }): Promise<'DONE'> {
    await tx.query('DELETE FROM study_review_sessions WHERE owner_id=$1::uuid', account.id);
    await tx.query(`DELETE FROM study_shared_strategies s USING study_folders f WHERE f.id=s.folder_id AND f.owner_id=$1::uuid`, account.id);
    await tx.query(`DELETE FROM study_progress_shares s USING study_folders f WHERE f.id=s.folder_id AND f.owner_id=$1::uuid`, account.id);
    await tx.query(`UPDATE study_folders SET status='DELETED',state=jsonb_build_object('version','1'),revision=revision+1,updated_at=clock_timestamp()
      WHERE owner_id=$1::uuid AND (status<>'DELETED' OR state<>jsonb_build_object('version','1'))`, account.id);
    await tx.query(`DELETE FROM study_ai_dispatches WHERE owner_id=$1::uuid AND state<>'RUNNING'`, account.id);
    return 'DONE';
  },
};
