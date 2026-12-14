import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';

type Transport = Pick<ClassroomClient, 'call'>;
export const generateClassroomCode = (api: Transport, id: string) => api.call<{ code: string }>(`/${id}/code`, 'POST', {});
export const resendInvitation = (api: Transport, id: string, email: string | undefined) => api.call(`/${id}/invitations`, 'POST', { email });
export const revokeInvitation = (api: Transport, id: string, invitationId: string) => api.call(`/${id}/invitations/${invitationId}/revoke`, 'POST', {});
