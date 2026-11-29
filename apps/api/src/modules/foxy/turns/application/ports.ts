import type { FoxyGroundingSnapshot } from '../../../../../../../src/core/domain/foxy/grounding.ts';
import type { FoxyAnswer } from '../../../../../../../src/core/domain/foxy/resource.ts';
import type { SendFoxyMessage } from '../../../../../../../src/core/domain/foxy/foxy-ai.ts';
import type { SqlTransaction } from '../../../../../../../src/core/contracts/sql.ts';
type Citation = {
    sourceId: string;
    documentKey: string | null;
    page: number | null;
};
type Page = {
    afterSequence: number;
    limit: number;
};
type Metadata = {
    model: string;
    promptVersion?: string;
    schemaVersion: string;
};
export interface FoxyTurnRepositoryPort {
    cancel(tx: SqlTransaction, owner: string, conversationId: string, turnId: string): ReturnType<FoxyTurnRepositoryPort['get']>;
    replay(tx: SqlTransaction, owner: string, conversationId: string, requestId: string, hash: string): Promise<{
        created: boolean;
        turn: {
            id: string;
            sequence: number;
            state: string;
        };
        conversationRevision: string;
    } | null>;
    enqueue(tx: SqlTransaction, owner: string, conversationId: string, input: SendFoxyMessage, snapshot: FoxyGroundingSnapshot, hash: string, metadata: Metadata): Promise<{
        created: boolean;
        turn: {
            id: string;
            sequence: number;
            state: string;
        };
        conversationRevision: string;
    }>;
    get(tx: SqlTransaction, owner: string, conversationId: string, turnId: string): Promise<{
        classroomSources?: { revision: string; used: {sourceId:string;title:string}[]; excluded: {sourceId:string;title:string;reason:string}[] };
        id: string;
        sequence: number;
        state: string;
        purpose: string;
        message: string;
        answer: FoxyAnswer | null;
        errorCode: string | null;
        createdAt: string;
        citations: Citation[];
    } | null>;
    list(tx: SqlTransaction, owner: string, conversationId: string, page: Page): Promise<{
        classroomSources?: { revision: string; used: {sourceId:string;title:string}[]; excluded: {sourceId:string;title:string;reason:string}[] };
        id: string;
        sequence: number;
        state: string;
        purpose: string;
        message: string;
        answer: FoxyAnswer | null;
        errorCode: string | null;
        createdAt: string;
        citations: Citation[];
    }[]>;
}
