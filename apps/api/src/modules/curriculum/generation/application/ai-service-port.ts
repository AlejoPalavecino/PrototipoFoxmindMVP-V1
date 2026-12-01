import type { ActivityGenerationCatalog, ActivityGenerationView } from '../../../../../../../src/core/domain/activities/activity-generation.ts';
import type { ExtractionView } from '../../../../../../../src/core/domain/curriculum/ai.ts';
import type { QueueResult } from './ai-contracts.ts';
import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
export interface ClassroomAiServicePort {
    start: (request: RequestContext, draftId: string, input: unknown) => Promise<QueueResult>;
    get: (request: RequestContext, draftId: string, id: string) => Promise<ExtractionView>;
    retry: (request: RequestContext, draftId: string, id: string, input: unknown) => Promise<QueueResult>;
    apply: (request: RequestContext, draftId: string, id: string, input: unknown) => Promise<{
        extractionId: string;
        appliedRevision: string;
        draft: {
            id: string;
            revision: string;
            payload: Record<string, unknown>;
            publishedClassroomId: string | null;
        };
    }>;
}
