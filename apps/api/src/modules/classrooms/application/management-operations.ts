import type { ClassroomCodePreview, InvitationBatchReceipt, InvitationBatchRecipient } from '../../../../../../src/core/contracts/classrooms.ts';
import type { Actor, Transaction } from '../access/public.ts';
import type { ClassroomAccess, PreviewTokenPort, EnrollmentPort } from '../access/public.ts';
import type { RequestContext } from '../../../../../../src/core/contracts/request-context.ts';
export interface DraftRow { id: string; owner_id: string; revision: bigint; payload: unknown; published_classroom_id: string | null }
export interface DraftLookup { draft(tx: Transaction, actor: Actor, id: string): Promise<DraftRow> }
export interface DraftOperations {
 randomUUID(): string;
 publishDraft(draft: DraftLookup, request: RequestContext, id: string, input: unknown): Promise<{ id: string; code: null | string }>;
 updateSettings(draft: DraftLookup, request: RequestContext, id: string, input: unknown): Promise<{ revision: string }>;
}
export interface MembershipAccess extends Pick<ClassroomAccess, 'run' | 'classroom'>, EnrollmentPort {
 tokens: PreviewTokenPort;
 /** Keys of the classroom code HMAC (S7). */
 codeKeys?: { readonly signingKey?: Buffer; readonly codeDigestKey?: Buffer };
 membershipEvent(tx: Transaction, enrollmentId: string, periodId: string, event: string): Promise<void>;
 recordActivityEligibility(tx: Transaction, classroomId: string, event: {enrollment: string} | {publication: string}): Promise<void>;
}
export interface MembershipOperations {
 randomUUID(): string;
 digest(text: string): string;
 recordActivityEligibility: MembershipAccess['recordActivityEligibility'];
 previewCodeOperation(capability: MembershipAccess, request: RequestContext, input: unknown): Promise<ClassroomCodePreview>;
 confirmCodeOperation(capability: MembershipAccess, request: RequestContext, confirmation: unknown): Promise<{id: string}>;
 endMembershipOperation(capability: MembershipAccess, request: RequestContext, id: string, studentId: string | null): Promise<{ok: boolean}>;
 membersOperation(capability: MembershipAccess, request: RequestContext, id: string, history?: boolean): Promise<{ firstName: string; lastName: string }[]>;
}
export interface InvitationOperations {
 batch: {
  reserve(request: RequestContext, classroomId: string, input: unknown): Promise<InvitationBatchReceipt>;
  read(request: RequestContext, classroomId: string, requestId: unknown): Promise<InvitationBatchReceipt>;
  emit(request: RequestContext, classroomId: string, requestId: unknown, index: number): Promise<InvitationBatchRecipient>;
 };
 invite(request: RequestContext, classroomId: string, input: unknown): Promise<{delivery: string; id: string;generation: string}>;
 recipient(envelope: string, aad: string): string;
}
