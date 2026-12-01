import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
/** Minimal structural operations consumed by the curriculum/plan transport. */
export interface PlanHttpOperations {
    changePlan(request: RequestContext, classroomId: string, input: unknown): Promise<unknown>;
}
