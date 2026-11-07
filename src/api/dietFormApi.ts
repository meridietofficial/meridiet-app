import apiClient from './client'
import ENDPOINTS from './endpoints'

export type DietFormCreateResponse = {
  success: true
  message: string
  data: { id: number }
}

export type DietFormResponse = {
  success: true
  message: string
  data: Record<string, unknown>
}

const dietFormApi = {
  create: (payload: Record<string, unknown>) =>
    apiClient.apiPost<DietFormCreateResponse>(ENDPOINTS.dietForm.create, payload),

  update: (formId: number, payload: Record<string, unknown>) =>
    apiClient.apiPut<DietFormResponse>(`${ENDPOINTS.dietForm.update}/${formId}`, payload),

  submitForm: (formId: number) =>
    apiClient.apiPost<DietFormResponse>(`${ENDPOINTS.dietForm.submit}/${formId}/submit`),
}

export default dietFormApi
