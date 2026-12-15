import type { CatalogRepository } from './classroom-queries-repository.ts';
import type { ClassroomRuntimeAccess } from '../../access/public.ts';
type QueryAccess = Pick<ClassroomRuntimeAccess,'run'|'classroom'|'ports'> & { summary(row: ClassroomRow & {revision?: bigint}, actorId?: string): {id: string;name: string;subject: string;division: string;academicYear: number;timezone: string;coverKey: string;archived: boolean;teacher: string|undefined;role: string;revision: string|undefined;aiGradingEnabled?: boolean;aiGradingAvailable?: boolean} };
import type { ClassroomRow } from '../../access/public.ts';
import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
import { cutListPage, readListPosition, type ListCursorCodec, type ListPageQuery } from '../../../../../../../src/core/domain/shared/page.ts';
import { fail } from '../../../../../../../src/core/domain/classrooms/policy.ts';
const invalid = (): never => fail('INVALID_INPUT');


export function createCatalogOperations(repository: CatalogRepository, dependencies: { readCode(key: Buffer, envelope: string, aad: string, previous?: readonly Buffer[]): { code?: unknown };
  codeDigests(keys: QueryAccess['ports'], code: string): string[];
  /** P4: signs the cursor of `?limit&cursor`; without it the list cannot be paged. */
  cursors?: ListCursorCodec }) {
const { readCode: decryptDelivery, codeDigests, cursors } = dependencies;
/** Without `page` every classroom, as always; with it one page of the combined list and its `nextCursor` (P4). */
function mine(context: QueryAccess, request: RequestContext, page: ListPageQuery | null = null) {
    return context.run(request, false, async (tx, actor) => {
      if (page && !cursors) return invalid();
      const after = page?.cursor ? readListPosition(cursors!, page.cursor, [actor.id], invalid) : null;
      const read = await repository.listAccessible(tx, { actorId: actor.id, ...(page ? { page: { limit: page.limit + 1, after } } : {}) });
      const cut = page ? cutListPage(cursors!, [actor.id], read, page.limit) : { rows: read, nextCursor: null };
      const rows = cut.rows;
      const result = {
        teach: rows
          .filter((c) => c.teacher_id === actor.id)
          .map((c) => ({ ...context.summary(c, actor.id), planProgress: c.plan_progress,
            studentCount: c.student_count })),
        study: rows
          .filter((c) => c.teacher_id !== actor.id)
          .map((c) => ({ ...context.summary(c, actor.id), planProgress: c.plan_progress,
            studentCount: c.student_count })),
      };
      return page ? { ...result, nextCursor: cut.nextCursor } : result;
    });
  }
function detail(context: QueryAccess, request: RequestContext, id: string) {
    return context.run(request, false, async (tx, actor) => {
      const row = await context.classroom(tx, actor, id);
      const units = await repository.listUnits(tx, { classroomId: id });
      const plans = await repository.listPlans(tx, { classroomId: id });
      const [membership] = await repository.countMembers(tx, { classroomId: id });
      const topics = units.flatMap((unit: { topics: { status: string }[] }) => unit.topics);
      let accessCode:string|null=null;
      if(row.teacher_id===actor.id){
        const [active]=await repository.readAccessCode(tx, { classroomId: id });
        if(active?.code_envelope)try{
          const decoded=decryptDelivery(context.ports.deliveryKey,active.code_envelope,`classroom-access:${id.toLowerCase()}`,context.ports.previousDeliveryKeys);
          if(typeof decoded?.code==='string'&&codeDigests(context.ports,decoded.code).includes(active.code_digest))accessCode=decoded.code;
        }catch{/* Historical codes or changed key require explicit regeneration. */}
      }
      return { ...context.summary(row, actor.id), units, plans, studentCount: membership.count,
        ...(row.teacher_id===actor.id?{accessCode}:{}),
        planProgress: { taught: topics.filter((topic: { status: string }) => topic.status === 'TAUGHT').length, total: topics.length } };
    });
  }

return { mine, detail };
}
