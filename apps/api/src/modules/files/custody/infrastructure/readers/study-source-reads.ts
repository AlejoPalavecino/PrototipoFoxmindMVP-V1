import type { SqlTransaction } from '../../../../../../../../src/core/contracts/sql.ts';

/** Files' side of Study's source reads (D6: SQL out of the host). The host composes them into Study's file port. */
export type ReadyAttachmentRow = { id: string; name: string; extension: string; conversation_id: string };
export function readyFolderAttachments(tx: SqlTransaction, ownerId: string, folderId: string, conversationId: string | null) {
  return tx.query<ReadyAttachmentRow>(`SELECT id,name,extension,conversation_id FROM chat_attachments
        WHERE owner_id=$1::uuid AND folder_id=$2::uuid AND ($3::uuid IS NULL OR conversation_id=$3::uuid)
        AND ready_at IS NOT NULL AND removed_at IS NULL ORDER BY created_at,id`, ownerId, folderId, conversationId);
}
export type ReadyMaterialFile = { storage_key: string; extension: string; size_bytes: bigint; digest: string; validated_digest: string; scanned_digest: string };
/** A published material's ready file, readable by a student enrolled in its classroom. */
export async function readyMaterialFileForStudent(tx: SqlTransaction, fileId: string, materialId: string, classroomId: string, studentId: string) {
  const [row] = await tx.query<ReadyMaterialFile>(`SELECT f.storage_key,f.extension,f.size_bytes,c.digest,c.validated_digest,c.scanned_digest FROM files f
        JOIN uploads u ON u.file_id=f.id JOIN file_custodies c ON c.file_id=f.id
        JOIN materials m ON m.file_id=f.id AND m.id=$2::uuid AND m.classroom_id=$3::uuid
        WHERE f.id=$1::uuid AND m.deleted_at IS NULL AND NOT EXISTS(SELECT 1 FROM material_revisions mr WHERE mr.previous_id=m.id)
        AND EXISTS(SELECT 1 FROM enrollments e JOIN membership_periods p ON p.enrollment_id=e.id AND p.ended_at IS NULL WHERE e.student_id=$4::uuid AND e.classroom_id=m.classroom_id)
        AND u.status='COMPLETED' AND c.phase='ready' AND c.purpose='material' AND c.digest=c.validated_digest AND c.digest=c.scanned_digest
        AND f.validation_status='APPROVED' AND f.scan_status='CLEAN' AND f.blob_deleted_at IS NULL`, fileId, materialId, classroomId, studentId);
  return row;
}
