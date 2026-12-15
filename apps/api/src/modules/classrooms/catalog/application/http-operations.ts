import type { ListPageQuery } from '../../../../../../../src/core/domain/shared/page.ts';
import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
/** Minimal structural operations consumed by the classrooms/catalog transport. */
export interface CatalogHttpOperations {
    mine(request: RequestContext, page?: ListPageQuery | null): Promise<unknown>;
    search(request: RequestContext, query: URLSearchParams): Promise<unknown>;
    listDrafts(request: RequestContext): Promise<unknown>;
    createDraft(request: RequestContext): Promise<unknown>;
    getDraft(request: RequestContext, draftId: string): Promise<unknown>;
    saveDraft(request: RequestContext, draftId: string, input: unknown): Promise<unknown>;
    deleteDraft(request: RequestContext, draftId: string, input: unknown): Promise<unknown>;
    publishDraft(request: RequestContext, draftId: string, input: unknown): Promise<unknown>;
    previewCode(request: RequestContext, code: unknown): Promise<unknown>;
    confirmCode(request: RequestContext, confirmation: unknown): Promise<unknown>;
    pendingInvitations(request: RequestContext): Promise<unknown>;
    declineInvitation(request: RequestContext, invitationId: string): Promise<unknown>;
    acceptInvitation(request: RequestContext, invitationId: string): Promise<unknown>;
    detail(request: RequestContext, classroomId: string): Promise<unknown>;
    updateSettings(request: RequestContext, classroomId: string, input: unknown): Promise<unknown>;
    setArchive(request: RequestContext, classroomId: string, input: unknown): Promise<unknown>;
    rotateCode(request: RequestContext, classroomId: string): Promise<unknown>;
    members(request: RequestContext, classroomId: string, includeHistory: boolean): Promise<unknown>;
    studentSummary(request: RequestContext, classroomId: string, studentId: string): Promise<unknown>;
    listInvitations(request: RequestContext, classroomId: string): Promise<unknown>;
    invite(request: RequestContext, classroomId: string, input: unknown): Promise<unknown>;
    reserveInvitationBatch(request: RequestContext, classroomId: string, input: unknown): Promise<unknown>;
    readInvitationBatch(request: RequestContext, classroomId: string, batchId: string): Promise<unknown>;
    emitInvitationBatchRecipient(request: RequestContext, classroomId: string, batchId: string, index: number): Promise<unknown>;
    revokeInvitation(request: RequestContext, classroomId: string, invitationId: string): Promise<unknown>;
    leave(request: RequestContext, classroomId: string): Promise<unknown>;
    remove(request: RequestContext, classroomId: string, studentId: string): Promise<unknown>;
}
