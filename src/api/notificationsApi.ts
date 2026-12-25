import apiClient from './client'
import ENDPOINTS from './endpoints'

export type AppNotification = {
  id: number
  user_id: number
  title: string
  body: string
  type: 'appointment' | 'diet_plan' | 'payment' | 'general'
  data: { appointment_id?: number; plan_id?: number } | null
  is_read: boolean
  created_at: string
}

type ListResponse = {
  success: true
  data: {
    notifications: AppNotification[]
    total: number
    page: number
    limit: number
    total_pages: number
  }
}

type CountResponse = { success: true; data: { count: number } }

const notificationsApi = {
  list: (page = 1) =>
    apiClient.apiGet<ListResponse>(`${ENDPOINTS.user.notifications}?page=${page}`),

  unreadCount: () =>
    apiClient.apiGet<CountResponse>(ENDPOINTS.user.notificationsUnread),

  markRead: (id: number) =>
    apiClient.apiPatch(`${ENDPOINTS.user.notifications}/${id}/read`, {}),

  markAllRead: () =>
    apiClient.apiPatch(ENDPOINTS.user.notificationsReadAll, {}),
}

export default notificationsApi
