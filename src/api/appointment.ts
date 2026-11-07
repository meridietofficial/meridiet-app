import apiClient from './client'
import ENDPOINTS from './endpoints'

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show'

export type Appointment = {
  id: number
  dietitian_id: number
  user_id: number
  date: string
  slot: string
  status: AppointmentStatus
  type: 'online' | 'offline'
  notes?: string
  client_name?: string
  client_avatar?: string | null
  dietitian_name?: string
  dietitian_avatar?: string | null
  fee?: number
  created_at: string
}

export type DashboardStats = {
  total_appointments: number
  today_appointments: number
  pending_appointments: number
  total_clients: number
  monthly_revenue: number
  total_revenue: number
  upcoming: Appointment[]
  recent_activity: Array<{
    id: number
    type: string
    message: string
    created_at: string
  }>
}

const appointmentApi = {
  getSlots: (dietitianId: number, date: string) =>
    apiClient.apiGet<{ success: true; data: string[] }>(
      `${ENDPOINTS.appointment.slots}?dietitian_id=${dietitianId}&date=${date}`
    ),

  myAppointments: (params?: { status?: string; page?: number }) => {
    const qs = new URLSearchParams()
    if (params?.status) qs.set('status', params.status)
    if (params?.page)   qs.set('page', String(params.page))
    const query = qs.toString()
    return apiClient.apiGet<{ success: true; data: Appointment[] }>(
      `${ENDPOINTS.appointment.my}${query ? '?' + query : ''}`
    )
  },

  dietitianAppointments: (params?: { status?: string; date?: string }) => {
    const qs = new URLSearchParams()
    if (params?.status) qs.set('status', params.status)
    if (params?.date)   qs.set('date', params.date)
    const query = qs.toString()
    return apiClient.apiGet<{ success: true; data: Appointment[] }>(
      `${ENDPOINTS.appointment.dietitianList}${query ? '?' + query : ''}`
    )
  },

  getOne: (id: number) =>
    apiClient.apiGet<{ success: true; data: Appointment }>(
      `${ENDPOINTS.appointment.single}/${id}`
    ),

  updateStatus: (id: number, status: AppointmentStatus) =>
    apiClient.apiPatch<{ success: true; message: string }>(
      `${ENDPOINTS.appointment.updateStatus}/${id}/status`,
      { status }
    ),

  getDashboardStats: () =>
    apiClient.apiGet<{ success: true; data: DashboardStats }>(
      ENDPOINTS.appointment.dashboardStats
    ),

  getReviews: () =>
    apiClient.apiGet<{ success: true; data: unknown[] }>(
      ENDPOINTS.appointment.dietitianReviews
    ),

  createOrder: (body: { dietitian_id: number; appointment_date: string; slot: string; name: string; email?: string; phone?: string; notes?: string; coupon_code?: string }) =>
    apiClient.apiPost<{ success: true; data: { order_id: string; key_id: string; amount: number; currency: string; appointment_id: number } }>(
      ENDPOINTS.appointment.createOrder,
      body
    ),

  verifyPayment: (data: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) =>
    apiClient.apiPost<{ success: true; message: string }>(
      ENDPOINTS.appointment.verify,
      data
    ),

  failedPayment: (orderId: string) =>
    apiClient.apiPost<{ success: true; message: string }>(
      ENDPOINTS.appointment.failed,
      { razorpay_order_id: orderId }
    ),
}

export default appointmentApi
