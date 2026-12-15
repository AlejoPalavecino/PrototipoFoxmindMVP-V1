import type { SqlTransaction } from '../../../../../../../../src/core/contracts/sql.ts';

type Transaction = <T>(work: (tx: SqlTransaction) => Promise<T>) => Promise<T>;

/**
 * Removes the bytes of discarded Foxy private visuals (REQ-014 of odd/tasks/audit-closure.md). Until 2026-11-30
 * nothing did, even for visuals a teacher discarded; the account erasure discards all of a person's visuals too.
 * Bytes are removed outside any transaction (B1); the row then records it the way its guard allows: blob and quota
 * released together, charge set to zero, which also frees the owner's visual quota (the sum of `charge_bytes`).
 * Idempotent: two cleaners may remove the same key, and only the first records it.
 */
export async function cleanDiscardedVisuals(transaction: Transaction, storage: { remove(key: string): Promise<void> }, limit = 100) {
  const candidates = await transaction(tx => tx.query<{ id: string; storage_key: string }>(`SELECT id,storage_key FROM foxy_visual_assets
    WHERE state='DISCARDED' AND blob_deleted_at IS NULL AND (lease_until IS NULL OR lease_until<=clock_timestamp())
    ORDER BY discarded_at,id LIMIT $1::int`, limit));
  let deleted = 0, failed = 0;
  for (const candidate of candidates) {
    try {
      await storage.remove(candidate.storage_key);
      const rows = await transaction(tx => tx.query(`UPDATE foxy_visual_assets SET blob_deleted_at=clock_timestamp(),quota_released_at=clock_timestamp(),
        charge_bytes=0,revision=revision+1,updated_at=clock_timestamp() WHERE id=$1::uuid AND state='DISCARDED' AND blob_deleted_at IS NULL
        RETURNING id`, candidate.id));
      deleted += rows.length;
    } catch { failed++; }
  }
  return { deleted, failed };
}
