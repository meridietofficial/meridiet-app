import apiClient from './client'
import ENDPOINTS from './endpoints'

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show'

export type Appointment = {
  id: number
  dietitian_id: number
  user_id: number
  name: string
  email: string
  phone: string
  appointment_date: string
  slot: string
  duration: number
  session_type: 'video_call' | 'in_person' | 'chat'
  fee: number
  currency: string
  status: AppointmentStatus
  payment_status: string
  payment_id: string | null
  order_id: string | null
  notes: string | null
  missed_reason: string | null
  user_rating: number | null
  user_review: string | null
  user_reviewed_at: string | null
  is_follow_up: 0 | 1
  parent_appointment_id: number | null
  follow_up_type: 'paid' | 'free' | null
  agora_channel_name: string | null
  video_call_status: string | null
  recording_url: string | null
  call_started_at: string | null
  call_ended_at: string | null
  call_duration_seconds: number | null
  created_at: string
  updated_at: string
  dietitian: {
    id: number
    full_name: string
    avatar_url: string | null
    city: string
    state: string
  }
  diet_plan: {
    id: number
    status: string
    pdf_url: string | null
  } | null
  join_url?: string | null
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

  // Test endpoints — always use Razorpay test credentials regardless of server config
  testCreateOrder: (body: { dietitian_id: number; appointment_date: string; slot: string; name: string; email?: string; phone?: string; notes?: string; coupon_code?: string }) =>
    apiClient.apiPost<{ success: true; data: { order_id: string; key_id: string; amount: number; currency: string; appointment_id: number } }>(
      ENDPOINTS.appointment.testCreateOrder,
      body
    ),

  testVerifyPayment: (data: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) =>
    apiClient.apiPost<{ success: true; message: string }>(
      ENDPOINTS.appointment.testVerify,
      data
    ),

  testFailedPayment: (orderId: string) =>
    apiClient.apiPost<{ success: true; message: string }>(
      ENDPOINTS.appointment.testFailed,
      { razorpay_order_id: orderId }
    ),

  joinCall: (id: number) =>
    apiClient.apiPost<{
      success: true
      data: {
        channel_name: string
        token: string
        uid: number
        app_id: string
        expires_at: number
        max_duration_seconds: number
        meet_url: string
      }
    }>(
      `${ENDPOINTS.appointment.joinCall}/${id}/join-call`,
      {}
    ),

  leaveCall: (id: number) =>
    apiClient.apiPost<{ success: true }>(
      `${ENDPOINTS.appointment.leaveCall}/${id}/leave-call`,
      {}
    ),

  bookWithWallet: (body: { dietitian_id: number; appointment_date: string; slot: string; name: string; email?: string; phone?: string; session_type?: string; notes?: string; coupon_code?: string }) =>
    apiClient.apiPost<{ success: true; data: { appointment_id: number; status: string; payment_status: string; appointment_date: string; slot: string; amount_charged: number } }>(
      ENDPOINTS.appointment.bookWithWallet,
      body
    ),
}

export default appointmentApi
