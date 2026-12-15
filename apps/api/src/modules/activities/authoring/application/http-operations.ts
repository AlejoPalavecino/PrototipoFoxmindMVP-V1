import type { ListPageQuery } from '../../../../../../../src/core/domain/shared/page.ts';
import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
/** Minimal structural operations consumed by the activities/authoring transport. */
export interface AuthoringHttpOperations {
    listActivities(request: RequestContext, classroomId: string, page?: ListPageQuery | null): Promise<unknown>;
    changeActivities(request: RequestContext, classroomId: string, input: unknown): Promise<unknown>;
    activityDeadlineChoices(request: RequestContext, classroomId: string, input: unknown): Promise<unknown>;
    activityDetail(request: RequestContext, classroomId: string, activityId: string, preview?: boolean): Promise<unknown>;
}
