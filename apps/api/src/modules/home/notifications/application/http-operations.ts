import type { NotificationPageQuery } from '../../../../../../../src/core/domain/home/notifications.ts';
import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
/** Minimal structural operations consumed by the home/notifications transport. */
export interface NotificationsHttpOperations {
    listNotifications(request: RequestContext): Promise<unknown>;
    listNotificationPage(request: RequestContext, query: NotificationPageQuery): Promise<unknown>;
    readAllNotifications(request: RequestContext): Promise<unknown>;
    openNotification(request: RequestContext, notificationId: string): Promise<unknown>;
    readNotification(request: RequestContext, notificationId: string, read: boolean): Promise<unknown>;
}
