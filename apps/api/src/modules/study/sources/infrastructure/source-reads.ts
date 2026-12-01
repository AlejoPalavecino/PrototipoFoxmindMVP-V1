import type { SqlTransaction } from '../../../../../../../src/core/contracts/sql.ts';
import type { StudyUploadRow } from '../application/upload-ports.ts';

/** Study's own rows behind a source read (D6: SQL out of the host). */
export async function folderUpload(tx: SqlTransaction, fileId: string, folderId: string, ownerId: string, purpose: string) {
  const [row] = await tx.query<StudyUploadRow>('SELECT * FROM study_folder_uploads WHERE id=$1::uuid AND folder_id=$2::uuid AND owner_id=$3::uuid AND purpose=$4', fileId, folderId, ownerId, purpose);
  return row;
}
export async function folderReadState(tx: SqlTransaction, folderId: string, ownerId: string) {
  const [folder] = await tx.query<{ status: string; classroom_id: string | null }>(`SELECT status,linked_classroom_id::text AS classroom_id FROM study_folders WHERE id=$1::uuid AND owner_id=$2::uuid`, folderId, ownerId);
  return folder;
}
export async function ownUpload(tx: SqlTransaction, fileId: string, ownerId: string, folderId: string) {
  const [row] = await tx.query<StudyUploadRow>('SELECT * FROM study_folder_uploads WHERE id=$1::uuid AND owner_id=$2::uuid AND folder_id=$3::uuid', fileId, ownerId, folderId);
  return row;
}
