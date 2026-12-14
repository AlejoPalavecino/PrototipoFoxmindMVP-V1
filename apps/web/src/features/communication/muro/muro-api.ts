import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { WallData, WallRepliesPage, WallThreadData } from '../../../../../../src/core/contracts/communication.ts';

type Transport = Pick<ClassroomClient, 'call'>;
export const readWall = (api: Transport, roomId: string, signal?: AbortSignal) => api.call<WallData>(`/${roomId}/wall`, 'GET', undefined, signal);
export const readWallThread = (api: Transport, roomId: string, postId: string, suffix: string, signal?: AbortSignal) =>
  api.call<WallThreadData>(`/${roomId}/wall/${postId}${suffix}`, 'GET', undefined, signal);
export const operateWall = (api: Transport, roomId: string, body: { revision: string; operation: Record<string, unknown> }) => api.call(`/${roomId}/wall`, 'POST', body);
export const readWallPage = (api: Transport, roomId: string, cursor: string) => api.call<WallData>(`/${roomId}/wall?cursor=${encodeURIComponent(cursor)}`);
export const readWallReplies = (api: Transport, roomId: string, postId: string, cursor: string) =>
  api.call<WallRepliesPage>(`/${roomId}/wall/${postId}/replies?cursor=${encodeURIComponent(cursor)}`);
