import { api } from '../../lib/api'

export type NotificationItem = {
  id: string
  taskId: string | null
  title: string
  body: string | null
  createdAt: string
  read: boolean
}

export type NotificationsResponse = {
  items: NotificationItem[]
  unread: number
}

export function fetchNotifications(): Promise<NotificationsResponse> {
  return api<NotificationsResponse>('/notifications')
}

export function markNotificationRead(id: string): Promise<void> {
  return api<void>(`/notifications/${id}/read`, { method: 'POST' })
}

export function markAllNotificationsRead(): Promise<void> {
  return api<void>('/notifications/read-all', { method: 'POST' })
}
