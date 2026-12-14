import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';

export const relateTopic = (api: Pick<ClassroomClient, 'call'>, roomId: string, materials: boolean, body: { revision: string; operation: Record<string, unknown> }) =>
  api.call(`/${roomId}/${materials ? 'library' : 'activities'}`, 'POST', body);
