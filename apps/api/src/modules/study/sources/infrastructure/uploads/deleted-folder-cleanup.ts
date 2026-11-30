import type { SqlTransaction } from '../../../../../../../../src/core/contracts/sql.ts';

type Transaction = <T>(work: (tx: SqlTransaction) => Promise<T>) => Promise<T>;

/**
 * Removes what deleted study folders still hold (REQ-001 of odd/tasks/audit-closure.md). Until 2026-11-30 a deleted
 * folder kept its uploads in storage and its images in the database forever; the account erasure deletes every folder
 * of a person. Upload bytes go first, outside any transaction (B1), and the row only after, so a failure leaves the
 * row to retry; removing a key twice is harmless. Images keep their bytes in the row itself, so they are deleted in
 * one bounded statement.
 */
export async function cleanDeletedFolderBytes(transaction: Transaction, storage: { remove(key: string): Promise<void> }, limit = 100) {
  let deleted = 0, failed = 0;
  const candidates = await transaction(tx => tx.query<{ id: string; storage_key: string }>(`SELECT u.id,u.storage_key FROM study_folder_uploads u
    JOIN study_folders f ON f.id=u.folder_id WHERE f.status='DELETED' ORDER BY u.id LIMIT $1::int`, limit));
  for (const candidate of candidates) {
    try {
      await storage.remove(candidate.storage_key);
      const rows = await transaction(tx => tx.query(`DELETE FROM study_folder_uploads u USING study_folders f
        WHERE u.id=$1::uuid AND f.id=u.folder_id AND f.status='DELETED' RETURNING u.id`, candidate.id));
      deleted += rows.length;
    } catch { failed++; }
  }
  try {
    deleted += (await transaction(tx => tx.query(`DELETE FROM study_image_assets WHERE id IN (SELECT i.id FROM study_image_assets i
      JOIN study_folders f ON f.id=i.folder_id WHERE f.status='DELETED' LIMIT $1::int FOR UPDATE OF i SKIP LOCKED) RETURNING id`, limit))).length;
  } catch { failed++; }
  return { deleted, failed };
}
