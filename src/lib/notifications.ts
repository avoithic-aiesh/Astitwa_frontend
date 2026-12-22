import { apiRequest } from "./api";

export type NotificationItem = {
  id: string;
  userId: string;
  eventId: string | null;
  message: string;
  read: boolean;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
};

export async function getNotifications(): Promise<{
  notifications: NotificationItem[];
  unreadCount: number;
}> {
  const body = await apiRequest<{
    notifications?: NotificationItem[];
    unreadCount?: number;
  }>("/notifications");

  const notifications = body.notifications ?? [];
  const unreadCount =
    typeof body.unreadCount === "number"
      ? body.unreadCount
      : notifications.filter((n) => !n.isRead && !n.read).length;

  return { notifications, unreadCount };
}

export async function markNotificationRead(
  id: string
): Promise<NotificationItem> {
  const body = await apiRequest<{ notification: NotificationItem }>(
    `/notifications/${encodeURIComponent(id)}/read`,
    { method: "PATCH" }
  );
  return body.notification;
}

export async function markAllNotificationsRead(): Promise<{ updated: number }> {
  return apiRequest<{ updated: number }>("/notifications/read-all", {
    method: "PATCH",
  });
}
