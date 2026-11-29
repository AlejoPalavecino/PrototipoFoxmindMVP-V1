import type { CreateFoxyConversation, FoxyContext } from '../../../../../../../src/core/domain/foxy/foxy-ai.ts';
import type { SqlTransaction } from '../../../../../../../src/core/contracts/sql.ts';
export type FoxyConversation = {
    id: string;
    title: string;
    context: FoxyContext;
    revision: string;
};
export interface FoxyConversationRepositoryPort {
    create(tx: SqlTransaction, owner: string, input: CreateFoxyConversation, hash: string): Promise<{
        created: boolean;
        conversation: FoxyConversation;
    }>;
    get(tx: SqlTransaction, owner: string, id: string): Promise<FoxyConversation | null>;
    list(tx: SqlTransaction, owner: string, options: {
        limit: number;
    }): Promise<FoxyConversation[]>;
    listPage(tx: SqlTransaction, owner: string, options: {
        limit: number;
        after: {
            updatedAt: string;
            id: string;
        } | null;
        q?: string | undefined;
        context?: string | undefined;
    }): Promise<{
        items: FoxyConversation[];
        next: {
            updatedAt: string;
            id: string;
        } | null;
    }>;
    rename(tx: SqlTransaction, owner: string, id: string, revision: string, title: string): Promise<void>;
    remove(tx: SqlTransaction, owner: string, id: string, revision: string): Promise<void>;
}
