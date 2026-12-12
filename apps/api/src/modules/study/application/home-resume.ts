import type { HomeModules } from '../../../../../../src/core/domain/home/home.ts';
import { studyResumeItem, type StudyResumeRow } from '../domain/resume.ts';

interface ResumeQuery { query<T>(sql: string, ...values: unknown[]): Promise<T[]> }

/**
 * La carpeta activa de la cuenta con la práctica terminada más reciente; sin prácticas, la que cambió último. Sólo
 * carpetas propias y activas: nunca un borrador, una archivada, una borrada ni la carpeta de otra cuenta. Lee los
 * campos y las prácticas, no los materiales, las conversaciones ni los recibos.
 */
export async function readStudyResume(tx: ResumeQuery, ownerId: string, now: string): Promise<HomeModules['study']> {
  const rows = await tx.query<StudyResumeRow & { total: number }>(`SELECT f.id, f.state->'fields' AS fields,
    COALESCE(f.state->'practices','[]'::jsonb) AS practices, count(*) OVER ()::int AS total
    FROM study_folders f
    LEFT JOIN LATERAL (SELECT max(p->>'finalizedAt') AS last FROM jsonb_array_elements(
      CASE WHEN jsonb_typeof(f.state->'practices')='array' THEN f.state->'practices' ELSE '[]'::jsonb END) p
      WHERE p->>'status'='FINALIZED' AND p->'privatePractice' IS NOT NULL) practiced ON true
    WHERE f.owner_id=$1::uuid AND f.status='ACTIVE'
    ORDER BY practiced.last DESC NULLS LAST, f.updated_at DESC, f.id LIMIT 1`, ownerId);
  const [row] = rows;
  return { status: 'ready', items: row ? [studyResumeItem(row, Date.parse(now))] : [], totalItems: row?.total ?? 0, nextCursor: null };
}
