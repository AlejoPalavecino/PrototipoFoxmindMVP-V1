import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { InboxNotificationTarget, NotificationPage } from '../../../../../../src/core/contracts/notifications.ts';

type Transport = Pick<ClassroomClient, 'call'>;
export const readNotificationPage = (api: Transport, params: URLSearchParams, signal?: AbortSignal) =>
  api.call<NotificationPage>(`/notifications/page?${params}`, 'GET', undefined, signal);
export const openNotification = (api: Transport, path: string, signal?: AbortSignal) => api.call<InboxNotificationTarget>(path, 'POST', {}, signal);
export const setNotificationRead = (api: Transport, path: string, signal?: AbortSignal) => api.call(path, 'POST', {}, signal);
export const markAllNotificationsRead = (api: Transport, signal?: AbortSignal) =>
  api.call<{ read: true; updatedCount?: number }>('/notifications/read-all', 'POST', {}, signal);
