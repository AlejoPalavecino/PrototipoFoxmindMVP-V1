import type { ActivityGenerationCatalog, ActivityGenerationView, ActivityGenerationApplied } from '../../../../../../../src/core/domain/activities/activity-generation.ts';
import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
export interface ActivityAiServicePort {
 sources(request: RequestContext, classroomId: string): Promise<ActivityGenerationCatalog>;
 list(request: RequestContext, classroomId: string): Promise<{ jobs: ActivityGenerationView[] }>;
 start(request: RequestContext, classroomId: string, input: unknown): Promise<{ created: boolean; view: ActivityGenerationView }>;
 get(request: RequestContext, classroomId: string, id: string): Promise<ActivityGenerationView>;
 regenerate(request: RequestContext, classroomId: string, id: string, input: unknown): Promise<{ created: boolean; view: ActivityGenerationView }>;
 apply(request: RequestContext, classroomId: string, id: string, input: unknown): Promise<ActivityGenerationApplied>;
}
