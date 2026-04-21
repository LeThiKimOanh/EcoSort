import api from "@/constants/api";

export type NotificationItem = {
  id: number;
  type: string;
  title: string;
  body: string | null;
  read: boolean;
  readAt: string | null;
  metadata: unknown;
  createdAt: string;
};

export async function fetchNotifications(params?: {
  limit?: number;
  offset?: number;
}) {
  const res = await api.get<{ items: NotificationItem[] }>("/notifications", {
    params,
  });
  return res.data.items;
}

export async function fetchUnreadNotificationCount() {
  const res = await api.get<{ count: number }>("/notifications/unread-count");
  return res.data.count;
}

export async function markNotificationRead(id: number) {
  await api.patch(`/notifications/${id}/read`);
}

export async function markAllNotificationsRead() {
  await api.post("/notifications/read-all");
}

export async function deleteNotification(id: number) {
  await api.delete(`/notifications/${id}`);
}

export async function deleteNotifications(ids: number[]) {
  await api.post("/notifications/delete-many", { ids });
}
