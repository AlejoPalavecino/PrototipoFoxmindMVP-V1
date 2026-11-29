import type { EditFoxyResource } from '../../../../../../../src/core/domain/foxy/resource.ts';
import type { FoxyContext, SendFoxyMessage } from '../../../../../../../src/core/domain/foxy/foxy-ai.ts';
import type { SqlTransaction } from '../../../../../../../src/core/contracts/sql.ts';
import type { CreationKind, CreationStatus, CreationPageOptions } from '../../domain/catalog-input.ts';
import type { FoxyAspectRatio } from '../../../../../../../src/core/domain/foxy/visual.ts';
export type FoxyCreationDestination = {
    kind: 'MATERIAL' | 'ACTIVITY';
    classroomId: string;
    classroomName: string;
    id: string | null;
    state: Exclude<CreationStatus, 'PRIVATE'>;
};
export type FoxyCreation = {
    brief?: string;
    selection?: SendFoxyMessage['selection'];
    aspectRatio?: import('../../../../../../../src/core/domain/foxy/visual.ts').FoxyAspectRatio;
    id: string;
    kind: CreationKind;
    title: string;
    context: FoxyContext;
    conversationId: string;
    turnId: string | null;
    visualJobId: string | null;
    assetId: string | null;
    createdAt: string;
    status: CreationStatus;
    destinations: FoxyCreationDestination[];
};
export interface FoxyCreationRepositoryPort {
    listPage(tx: SqlTransaction, owner: string, input: CreationPageOptions): Promise<{
        items: FoxyCreation[];
        next: {
            createdAt: string;
            id: string;
        } | null;
    }>;
}
export interface FoxyResourceRepositoryPort {
    get(tx: SqlTransaction, owner: string, id: string): Promise<{
        id: string;
        conversationId: string;
        sourceTurnId: string;
        title: string;
        markdown: string;
        revision: string;
    } | null>;
    fromTurn(tx: SqlTransaction, owner: string, conversationId: string, turnId: string): Promise<{
        created: boolean;
        resource: {
            id: string;
            conversationId: string;
            sourceTurnId: string;
            title: string;
            markdown: string;
            revision: string;
        };
    }>;
    edit(tx: SqlTransaction, owner: string, id: string, input: EditFoxyResource): Promise<{
        edited: boolean;
        resource: {
            id: string;
            conversationId: string;
            sourceTurnId: string;
            title: string;
            markdown: string;
            revision: string;
        };
    }>;
}
