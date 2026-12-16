import apiClient from './client'
import ENDPOINTS from './endpoints'

export type AuthUser = {
  id: number
  full_name: string
  email: string
  phone_code: string
  phone_number: string
  role: string
  avatar_url: string | null
  wallet_balance?: number
}

export type AuthResponse = {
  success: true
  message: string
  data: {
    token: string
    user: AuthUser
  }
}

export type MessageResponse = {
  success: boolean
  message: string
}

const authApi = {
  register: (body: Record<string, unknown>) =>
    apiClient.apiPost<AuthResponse>(ENDPOINTS.auth.register, body),

  login: (body: { email_phone: string; password: string; role: string }) =>
    apiClient.apiPost<AuthResponse>(ENDPOINTS.auth.login, body),

  forgotPassword: (body: { email: string }) =>
    apiClient.apiPost<MessageResponse>(ENDPOINTS.auth.forgotPassword, body),

  resetPassword: (body: { token: string; password: string; confirm_password: string }) =>
    apiClient.apiPost<MessageResponse>(ENDPOINTS.auth.resetPassword, body),

  sendOtp: (body: { phone_code: string; phone_number: string }) =>
    apiClient.apiPost<MessageResponse>(ENDPOINTS.auth.sendOtp, body),

  verifyOtp: (body: { phone_code: string; phone_number: string; otp: string }) =>
    apiClient.apiPost<AuthResponse>(ENDPOINTS.auth.verifyOtp, body),

  resendOtp: (body: { phone_code: string; phone_number: string }) =>
    apiClient.apiPost<MessageResponse>(ENDPOINTS.auth.resendOtp, body),

  googleLogin: (body: { google_id: string; email: string; full_name: string; avatar_url?: string; user_type: string }) =>
    apiClient.apiPost<AuthResponse>(ENDPOINTS.auth.google, body),
}

export default authApi
