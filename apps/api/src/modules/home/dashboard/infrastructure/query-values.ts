import { sql, type SqlFragment } from '../../../../platform/database/sql.ts';

// SQL fragments shared by the Home queries. Every part is a fragment (B7): column expressions come from code.
export const instant = (expression: SqlFragment) => sql`to_char(${expression} AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;
export const roomJson = sql`jsonb_build_object('id',c.id,'name',c.name,'division',c.division,'subject',c.subject,
  'role',c.role,'coverKey',c.cover_key,'archived',c.archived_at IS NOT NULL,'timeZone',c.timezone)`;
export const baseJson = (id: SqlFragment, title: SqlFragment, target: SqlFragment) => sql`jsonb_build_object('id',${id},'title',${title},'classroom',${roomJson},'target',${target})`;
export const targetJson = (kind: SqlFragment, fields: SqlFragment = sql``) => sql`jsonb_build_object('kind','${kind}','classroomId',c.id${fields})`;
