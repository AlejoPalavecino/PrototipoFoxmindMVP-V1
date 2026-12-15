import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';

type Transport = Pick<ClassroomClient, 'call'>;
export const saveClassroomSettings = (api: Transport, id: string, body: Record<string, unknown>) => api.call<{ revision: string }>(`/${id}/settings`, 'PATCH', body);
export const archiveClassroom = (api: Transport, id: string, body: { archived: boolean; revision: string }) => api.call(`/${id}/archive`, 'POST', body);
