import type { SqlTransaction } from '../../../../../../../src/core/contracts/sql.ts';
import { sql } from '../../../../../../../src/core/contracts/sql-fragment.ts';
import { taughtClassroomRow } from '../../../classrooms/public.ts';
function fail(): never { throw Object.assign(new Error('FORBIDDEN'), { code: 'FORBIDDEN' }); }
export async function activeRoom(tx: SqlTransaction, owner: string, id: string): Promise<void> {
  const [room] = await tx.query(taughtClassroomRow(sql`id`, sql`$1::uuid`, sql`$2::uuid`, 'active', 'FOR SHARE'), id, owner);
  if (!room) return fail();
}

export async function ownedRoom(tx: SqlTransaction, owner: string, id: string): Promise<void> {
 const [owned] = await tx.query(taughtClassroomRow(sql`id`, sql`$1::uuid`, sql`$2::uuid`, 'any', 'FOR SHARE'), id, owner);
 if (!owned) return fail();
}

export async function activeClassroom(tx: SqlTransaction, classroomId: string, owner: string): Promise<boolean> { return (await tx.query(taughtClassroomRow(sql`id`, sql`$1::uuid`, sql`$2::uuid`, 'active', 'FOR SHARE'),classroomId,owner)).length > 0; }
