import type { SqlTransaction } from '../../../../../../../src/core/contracts/sql.ts';

/**
 * Foxy step of the account erasure (S8, C). Every conversation is deleted the usual logical way, so the conversation
 * purge removes it right away (erased owners skip the 30-day wait). A conversation that backs classroom material
 * cannot be removed: its messages, answers and resources are emptied and only the rows the publication needs stay;
 * the classroom keeps its own copy. Private visuals are discarded and the visual cleaner removes their bytes.
 */
export const ERASED_CONTENT = '[eliminado]';
export const foxyErasureStep = {
  name: 'foxy',
  async run(tx: SqlTransaction, account: { readonly id: string }): Promise<'DONE'> {
    await tx.query(`UPDATE foxy_conversations SET deleted_at=COALESCE(deleted_at,clock_timestamp()),title=$2,revision=revision+1,updated_at=clock_timestamp()
      WHERE owner_id=$1::uuid`, account.id, ERASED_CONTENT);
    await tx.query(`UPDATE foxy_turns SET message_text=$2,snapshot='{}'::jsonb,metadata='{}'::jsonb,
      answer=CASE WHEN answer IS NULL THEN NULL ELSE '{}'::jsonb END,reference_map=CASE WHEN reference_map IS NULL THEN NULL ELSE '{}'::jsonb END,
      source_report=CASE WHEN source_report IS NULL THEN NULL ELSE '{}'::jsonb END,updated_at=clock_timestamp()
      WHERE owner_id=$1::uuid AND message_text<>$2`, account.id, ERASED_CONTENT);
    await tx.query(`UPDATE foxy_resources SET title=$2,markdown=$2,revision=revision+1,updated_at=clock_timestamp()
      WHERE owner_id=$1::uuid AND markdown<>$2`, account.id, ERASED_CONTENT);
    await tx.query(`UPDATE foxy_visual_assets SET state='DISCARDED',discarded_at=clock_timestamp(),revision=revision+1,
      updated_at=clock_timestamp(),last_activity_at=clock_timestamp() WHERE owner_id=$1::uuid AND state<>'DISCARDED'`, account.id);
    return 'DONE';
  },
};
