import type { FoxyPublicationManagement, FoxyPublicationState, FoxyVisualPublicationSummary, PrepareFoxyVisualPublication } from '../../../../../../../src/core/domain/foxy/resource.ts';
import type { SqlTransaction } from '../../../../../../../src/core/contracts/sql.ts';
import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
export interface FoxyPublicationManagementRepositoryPort {
    inspect: (tx: SqlTransaction, owner: string, publicationId: string) => Promise<FoxyPublicationManagement>;
    retry: (tx: SqlTransaction, actorId: string, publicationId: string, input: unknown) => Promise<{
        publicationId: string;
        action: "RETRY";
        publicationRevision: string;
    }>;
    discard(tx: SqlTransaction, actorId: string, publicationId: string, input: unknown): Promise<{
        publicationId: string;
        action: "DISCARD";
        publicationRevision: string;
    }>;
}
export interface FoxyPublicationRepositoryPort {
    get(tx: SqlTransaction, owner: string, publicationId: string): Promise<{
        id: string;
        resourceId: string;
        resourceRevision: string;
        classroomId: string;
        unitId: string | null;
        topicId: string | null;
        title: string;
        state: FoxyPublicationState;
        revision: string;
    } | null>;
    list(tx: SqlTransaction, owner: string, resourceId: string, page: {
        limit: number;
        afterId: string | null;
    }): Promise<{
        items: {
            id: string;
            resourceId: string;
            resourceRevision: string;
            classroomId: string;
            unitId: string | null;
            topicId: string | null;
            title: string;
            state: FoxyPublicationState;
            revision: string;
        }[];
        nextAfterId: string | null;
    }>;
    inspect(tx: SqlTransaction, owner: string, publicationId: string): Promise<{
        publication: FoxyVisualPublicationSummary;
        editorialSnapshot?: { title: string; description: string | null; revision: string | null };
        classroomRevision: string;
        classroomArchived: boolean;
        errorCode: string | null;
    } | {
        publication: {
            id: string;
            resourceId: string;
            resourceRevision: string;
            classroomId: string;
            unitId: string | null;
            topicId: string | null;
            title: string;
            state: FoxyPublicationState;
            revision: string;
        };
        classroomRevision: string;
        classroomArchived: boolean;
        errorCode: string | null;
    }>;
    prepare(tx: SqlTransaction, owner: string, resourceId: string, input: unknown): Promise<{
        created: boolean;
        publication: {
            id: string;
            resourceId: string;
            resourceRevision: string;
            classroomId: string;
            unitId: string | null;
            topicId: string | null;
            title: string;
            state: FoxyPublicationState;
            revision: string;
        };
    }>;
}
export interface FoxyPublicationConfirmationRepositoryPort {
    confirm(tx: SqlTransaction, request: RequestContext, actorId: string, publicationId: string, input: unknown): Promise<{
        publicationId: string;
        materialId: string;
        publicationRevision: string;
        classroomRevision: string;
    }>;
}
export interface FoxyVisualPublicationRepositoryPort {
    prepare(tx: SqlTransaction, ownerId: string, assetId: string, input: PrepareFoxyVisualPublication): Promise<{
        created: boolean;
        publication: FoxyVisualPublicationSummary;
    }>;
    list(tx: SqlTransaction, ownerId: string, assetId: string, page: {
        limit: number;
        afterId: string | null;
    }): Promise<{
        items: FoxyVisualPublicationSummary[];
        nextAfterId: string | null;
    }>;
}
