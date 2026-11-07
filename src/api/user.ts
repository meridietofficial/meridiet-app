import apiClient from './client'
import ENDPOINTS from './endpoints'
import type { AuthUser } from './auth'

const userApi = {
  profile: () =>
    apiClient.apiGet<{ success: true; data: AuthUser }>(ENDPOINTS.user.profile),

  changePassword: (body: { current_password: string; new_password: string; confirm_password: string }) =>
    apiClient.apiPost<{ success: true; message: string }>(
      ENDPOINTS.user.changePassword,
      body
    ),
}

export default userApi
