import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { ClassroomCodePreview, InvitationBatchReceipt } from '../../../../../../src/core/contracts/classrooms.ts';

import { normalizeAccessCodeInput } from '../../../../../../src/core/domain/classrooms/access-code.ts';

export interface EnrollmentOperations {
  previewCode(code: string): Promise<ClassroomCodePreview>;
  confirmCode(confirmation: string): Promise<{ id: string }>;
  respondInvitation(id: string, decision: 'accept' | 'decline'): Promise<unknown>;
}
type Transport = Pick<ClassroomClient, 'call'>;
export const readInvitationBatch = (api: Transport, classroomId: string, requestId: string) =>
  api.call<InvitationBatchReceipt>(`/${classroomId}/invitations/batch/${requestId}`);
export const submitInvitationBatch = (api: Transport, classroomId: string, payload: { requestId: string; emails: string[] }) =>
  api.call<InvitationBatchReceipt>(`/${classroomId}/invitations/batch`, 'POST', payload);
export function createEnrollmentOperations(transport: Pick<ClassroomClient, 'call'>): EnrollmentOperations {
  return {
    previewCode: code => transport.call('/codes/preview', 'POST', {
      code: normalizeAccessCodeInput(code) ?? code.trim(),
    }),
    confirmCode: confirmation => transport.call('/codes/confirm', 'POST', { confirmation }),
    respondInvitation: (id, decision) => transport.call(`/invitations/${id}/${decision}`, 'POST', {}),
  };
}
