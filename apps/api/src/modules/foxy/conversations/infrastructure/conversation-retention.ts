import type { SqlTransaction } from '../../../../../../../src/core/contracts/sql.ts';

/**
 * Retention of deleted Foxy conversations (S8, second slice, decided 2026-11-29). A conversation deleted more than
 * 30 days ago is removed with what only it holds: turns, resources and their requests, conversation requests,
 * attachment links and the tombstones of attachments the attachment cleanup already emptied.
 *
 * Anything that cannot be removed excludes the whole conversation, decided in the candidate query so an
 * ineligible conversation never blocks the queue:
 * - a publication of one of its resources, in any state (the classroom material and its file outlive the chat);
 * - any visual asset or visual job (their triggers reject DELETE and no process removes their bytes yet);
 * - a turn still queued or running;
 * - an attachment held only by this conversation whose bytes the attachment cleanup has not removed yet.
 * See docs/engineering/data-model.md#retención-y-códigos-de-aula.
 */
export const DELETED_CONVERSATION_RETENTION_DAYS = 30;

// An erased account (S8, C) does not wait the 30 days: its conversations go on the next pass.
const eligible = `(c.deleted_at < clock_timestamp() - interval '${DELETED_CONVERSATION_RETENTION_DAYS} days'
    OR (c.deleted_at IS NOT NULL AND EXISTS (SELECT 1 FROM users u WHERE u.id=c.owner_id AND u.deleted_at IS NOT NULL)))
  AND NOT EXISTS (SELECT 1 FROM foxy_resources r JOIN foxy_publications p ON p.resource_id=r.id AND p.owner_id=r.owner_id
    WHERE r.conversation_id=c.id AND r.owner_id=c.owner_id)
  AND NOT EXISTS (SELECT 1 FROM foxy_visual_assets a WHERE a.conversation_id=c.id AND a.owner_id=c.owner_id)
  AND NOT EXISTS (SELECT 1 FROM foxy_visual_jobs j WHERE j.conversation_id=c.id AND j.owner_id=c.owner_id)
  AND NOT EXISTS (SELECT 1 FROM foxy_turns t WHERE t.conversation_id=c.id AND t.owner_id=c.owner_id AND t.state IN ('QUEUED','RUNNING'))
  AND NOT EXISTS (SELECT 1 FROM foxy_chat_attachment_links l JOIN chat_attachments a ON a.id=l.attachment_id AND a.owner_id=l.owner_id
    WHERE l.conversation_id=c.id AND l.owner_id=c.owner_id AND a.folder_id IS NULL AND a.cleaned_at IS NULL
      AND NOT EXISTS (SELECT 1 FROM foxy_chat_attachment_links o JOIN foxy_conversations oc ON oc.id=o.conversation_id AND oc.owner_id=o.owner_id
        WHERE o.attachment_id=a.id AND o.owner_id=a.owner_id AND o.conversation_id<>c.id AND o.removed_at IS NULL AND oc.deleted_at IS NULL))`;

type Transaction = <T>(work: (tx: SqlTransaction) => Promise<T>) => Promise<T>;

async function purgeOne(tx: SqlTransaction, skip: readonly string[], chosen: (id: string) => void): Promise<string | null> {
  const [candidate] = await tx.query<{ id: string; owner_id: string }>(`SELECT c.id,c.owner_id FROM foxy_conversations c
    WHERE ${eligible} AND NOT (c.id = ANY($1::uuid[])) ORDER BY c.deleted_at,c.id LIMIT 1 FOR UPDATE OF c SKIP LOCKED`, skip);
  if (!candidate) return null;
  const { id, owner_id: owner } = candidate;
  chosen(id);
  const attachments = (await tx.query<{ attachment_id: string }>(`SELECT attachment_id FROM foxy_chat_attachment_links
    WHERE conversation_id=$1::uuid AND owner_id=$2::uuid`, id, owner)).map(row => row.attachment_id);
  await tx.query(`DELETE FROM foxy_resource_requests q USING foxy_resources r
    WHERE q.resource_id=r.id AND q.owner_id=r.owner_id AND r.conversation_id=$1::uuid AND r.owner_id=$2::uuid`, id, owner);
  await tx.query('DELETE FROM foxy_resources WHERE conversation_id=$1::uuid AND owner_id=$2::uuid', id, owner);
  await tx.query('DELETE FROM foxy_turns WHERE conversation_id=$1::uuid AND owner_id=$2::uuid', id, owner);
  await tx.query('DELETE FROM foxy_conversation_requests WHERE conversation_id=$1::uuid AND owner_id=$2::uuid', id, owner);
  await tx.query('DELETE FROM foxy_chat_attachment_links WHERE conversation_id=$1::uuid AND owner_id=$2::uuid', id, owner);
  // Only emptied tombstones that nothing else points at: a folder copy keeps the row its source flag reads.
  await tx.query(`DELETE FROM chat_attachments a WHERE a.owner_id=$2::uuid AND (a.id = ANY($3::uuid[]) OR a.conversation_id=$1::uuid)
    AND a.folder_id IS NULL AND a.cleaned_at IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM foxy_chat_attachment_links l WHERE l.attachment_id=a.id AND l.owner_id=a.owner_id)
    AND NOT EXISTS (SELECT 1 FROM study_folder_uploads u WHERE u.id=a.id)`, id, owner, attachments);
  await tx.query('DELETE FROM foxy_conversations WHERE id=$1::uuid AND owner_id=$2::uuid', id, owner);
  return id;
}

/**
 * Purges up to `limit` eligible conversations, each in its own transaction. A conversation that fails is skipped for
 * the rest of this call, so it never stops the others; it is retried on the next pass. Returns how many were purged.
 */
export async function purgeDeletedFoxyConversations(transaction: Transaction, limit: number): Promise<number> {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new Error('INVALID_RETENTION_LIMIT');
  const failed: string[] = [];
  let purged = 0;
  while (purged + failed.length < limit) {
    let current: string | null = null;
    try {
      const id = await transaction(tx => purgeOne(tx, failed, chosen => { current = chosen; }));
      if (!id) break;
      purged++;
    } catch {
      // A failure before a candidate was chosen has nothing to skip: stop this pass instead of repeating it.
      if (current === null) break;
      failed.push(current);
    }
  }
  return purged;
}
