import type { WallPageQuery } from '../../../../../../../src/core/domain/communication/wall.ts';
import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
/** Minimal structural operations consumed by the communication/wall transport. */
export interface WallHttpOperations {
    listWall(request: RequestContext, classroomId: string, query: WallPageQuery): Promise<unknown>;
    wallThread(request: RequestContext, classroomId: string, postId: string, replyId?: string): Promise<unknown>;
    listWallReplies(request: RequestContext, classroomId: string, postId: string, query: WallPageQuery): Promise<unknown>;
    changeWall(request: RequestContext, classroomId: string, input: unknown): Promise<unknown>;
}
