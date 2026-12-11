import type { StudyProgressSharing } from '../../../../../../../src/core/contracts/study-progress-sharing.ts';
import type { StudyQuery } from '../../application/contracts.ts';
import type { SharedFolderRow, SharingFolder, StudyProgressSharingRepository } from '../application/service.ts';
import { taughtBy } from '../../../classrooms/public.ts';
import { sql } from '../../../../../../../src/core/contracts/sql-fragment.ts';

/** El consentimiento vale sólo con la carpeta activa y vinculada, el aula sin archivar y el período de membresía vigente. */
const visibleShares = `FROM study_progress_shares s
  JOIN study_folders f ON f.id=s.folder_id AND f.status='ACTIVE' AND f.linked_classroom_id=s.classroom_id
  JOIN classrooms c ON c.id=s.classroom_id AND c.archived_at IS NULL
  JOIN membership_periods p ON p.id=s.membership_period_id AND p.classroom_id=c.id AND p.ended_at IS NULL
  JOIN enrollments e ON e.id=p.enrollment_id AND e.classroom_id=c.id AND e.student_id=f.owner_id`;

// Dos textos fijos, para que la verificación con PREPARE vea ambos (D1 congela las consultas dinámicas).
const sharingFolder = `SELECT status, linked_classroom_id::text AS "linkedClassroomId"
      FROM study_folders WHERE id=$1::uuid AND owner_id=$2::uuid AND status<>'DELETED'`;
const sharingFolderForUpdate = `${sharingFolder} FOR UPDATE`;

export const studyProgressSharingRepository: StudyProgressSharingRepository = {
  async folder(tx, folderId, owner, write) {
    const [folder] = write
      ? await tx.query<SharingFolder>(sharingFolderForUpdate, folderId, owner)
      : await tx.query<SharingFolder>(sharingFolder, folderId, owner);
    return folder;
  },
  async audience(tx, owner, classroomId) {
    const [period] = await tx.query<{ id: string }>(`SELECT p.id FROM classrooms c
      JOIN enrollments e ON e.classroom_id=c.id AND e.student_id=$1::uuid
      JOIN membership_periods p ON p.enrollment_id=e.id AND p.classroom_id=c.id AND p.ended_at IS NULL
      WHERE c.id=$2::uuid AND c.archived_at IS NULL FOR SHARE OF c,p`, owner, classroomId);
    return period?.id;
  },
  async visibleToStudent(tx, folderId, owner) {
    const [sharing] = await tx.query<StudyProgressSharing>(`
      SELECT s.classroom_id::text AS "classroomId", s.consent_version AS "consentVersion",
        to_char(s.consented_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "consentedAt"
      ${visibleShares} WHERE f.id=$1::uuid AND f.owner_id=$2::uuid`, folderId, owner);
    return sharing;
  },
  async sharedFolderIds(tx, owner) {
    const rows = await tx.query<{ folderId: string }>(`SELECT f.id::text AS "folderId" ${visibleShares} WHERE f.owner_id=$1::uuid`, owner);
    return rows.map(row => row.folderId);
  },
  async upsert(tx, input) {
    const [sharing] = await tx.query<StudyProgressSharing>(`INSERT INTO study_progress_shares AS previous
      (folder_id,classroom_id,membership_period_id,age_confirmed,consent_version) VALUES($1::uuid,$2::uuid,$3::uuid,true,$4)
      ON CONFLICT(folder_id) DO UPDATE SET
        classroom_id=EXCLUDED.classroom_id, membership_period_id=EXCLUDED.membership_period_id,
        age_confirmed=true, consent_version=EXCLUDED.consent_version, consented_at=clock_timestamp()
      RETURNING classroom_id::text AS "classroomId", consent_version AS "consentVersion",
        to_char(consented_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "consentedAt"`,
    input.folderId, input.classroomId, input.periodId, input.consentVersion);
    return sharing;
  },
  async withdraw(tx, folderId) {
    await tx.query('DELETE FROM study_progress_shares WHERE folder_id=$1::uuid', folderId);
  },
};

/** D5: carpetas compartidas con el docente en sus aulas; con `studentId`, sólo las de ese estudiante. */
export function readSharedStudyFolders(tx: StudyQuery, input: { teacherId: string; classroomIds: readonly string[]; studentId?: string }) {
  if (!input.classroomIds.length) return Promise.resolve([] as SharedFolderRow[]);
  return tx.query<SharedFolderRow>(`SELECT c.id::text AS "classroomId", f.owner_id::text AS "studentId", f.state,
      to_char(s.consented_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "consentedAt"
    ${visibleShares}
    WHERE ${taughtBy(sql`c`, sql`$1::uuid`, 'any')} AND c.id=ANY($2::uuid[]) AND ($3::uuid IS NULL OR e.student_id=$3::uuid)
    ORDER BY c.id, f.owner_id, s.folder_id`, input.teacherId, [...input.classroomIds], input.studentId ?? null);
}
