import { baseJson, targetJson, instant } from './query-values.ts';
import { sql } from '../../../../platform/database/sql.ts';
import { teacherOf } from '../../../classrooms/public.ts';
export const queriesQuery = sql`SELECT p.id,
  ${baseJson(sql`p.id`, sql`coalesce(nullif(btrim(p.title),''),left(regexp_replace(p.body,'[[:cntrl:]]',' ','g'),160))`, targetJson(sql`wall`, sql`,'postId',p.id`))}
  || jsonb_build_object('authorName',concat(author.first_name,' ',author.last_name),'updatedAt',${instant(sql`GREATEST(p.created_at,p.edited_at,reply.changed_at)`)}) AS item,
  ${instant(sql`GREATEST(p.created_at,p.edited_at,reply.changed_at)`)} || '|' || p.id::text AS sort_key
  FROM rooms c JOIN wall_posts p ON p.classroom_id=c.id AND p.type='QUERY' AND p.removed_at IS NULL
  JOIN users author ON author.id=p.author_id
  LEFT JOIN LATERAL (SELECT max(GREATEST(created_at,edited_at)) AS changed_at FROM wall_replies
    WHERE post_id=p.id AND removed_at IS NULL) reply ON true
  WHERE c.role='teacher' AND c.archived_at IS NULL
    AND NOT EXISTS (SELECT 1 FROM wall_replies answer WHERE answer.post_id=p.id
      AND answer.author_id=${teacherOf(sql`c`)} AND answer.removed_at IS NULL)`;
export const materialsQuery = sql`SELECT m.id, ${baseJson(sql`m.id`, sql`m.title`, targetJson(sql`material`, sql`,'materialId',m.id`))}
  || jsonb_build_object('publishedAt',${instant(sql`m.created_at`)},'extension',f.extension) AS item,
  ${instant(sql`m.created_at`)} || '|' || m.id::text AS sort_key
  FROM rooms c JOIN materials m ON m.classroom_id=c.id AND m.deleted_at IS NULL
  JOIN files f ON f.id=m.file_id AND f.classroom_id=c.id
  JOIN file_custodies custody ON custody.file_id=f.id JOIN uploads u ON u.file_id=f.id
  WHERE NOT EXISTS(SELECT 1 FROM material_revisions mr WHERE mr.previous_id=m.id) AND c.archived_at IS NULL AND f.blob_deleted_at IS NULL AND custody.phase='ready'
    AND f.validation_status='APPROVED' AND f.scan_status='CLEAN' AND u.status='COMPLETED'
    AND custody.digest IS NOT NULL AND custody.digest=custody.validated_digest AND custody.digest=custody.scanned_digest`;
export const classroomsQuery = sql`SELECT c.id, ${baseJson(sql`c.id`, sql`c.name`, targetJson(sql`classroom`, sql`,'section','plan'`))}
  || CASE WHEN c.archived_at IS NULL THEN jsonb_build_object('planProgress',
      (SELECT jsonb_build_object('total',count(*)::int,'taught',count(*) FILTER (WHERE status='TAUGHT')::int)
       FROM topics WHERE classroom_id=c.id), 'nextTopic',
      (SELECT jsonb_build_object('unitId',u.id,'unitName',u.name,'topicId',t.id,'topicName',t.name)
       FROM topics t JOIN units u ON u.id=t.unit_id AND u.classroom_id=c.id
       WHERE t.classroom_id=c.id AND t.status<>'TAUGHT' ORDER BY CASE WHEN t.status='NEXT' THEN 0 ELSE 1 END,u.position,u.id,t.position,t.id LIMIT 1)) ELSE '{}'::jsonb END AS item,
  CASE WHEN c.archived_at IS NULL THEN '0|' ELSE '1|' END || c.name || '|' || c.id::text AS sort_key FROM rooms c`;
