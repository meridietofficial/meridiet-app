import AsyncStorage from '@react-native-async-storage/async-storage'

export const BASE_URL = 'https://api.meridiet.com/api/v1'

export class ApiError extends Error {
  errorCode?: string
  constructor(message: string, errorCode?: string) {
    super(message)
    this.name = 'ApiError'
    this.errorCode = errorCode
  }
}

async function getHeaders(extra?: Record<string, string>): Promise<Record<string, string>> {
  const token = await AsyncStorage.getItem('meri_diet_token')
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(extra ?? {}),
  }
}

async function getAuthOnlyHeaders(extra?: Record<string, string>): Promise<Record<string, string>> {
  const token = await AsyncStorage.getItem('meri_diet_token')
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(extra ?? {}),
  }
}

// AuthContext registers this so an expired token triggers a full logout (state + storage).
let _onSessionExpired: (() => void) | null = null
export function registerSessionExpiredHandler(handler: () => void) {
  _onSessionExpired = handler
}

// On 401/expired token we clear storage, fire the handler (updates React state → Welcome screen), then throw.
async function request<T>(endpoint: string, options: RequestInit): Promise<T> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15000)
  let res: Response
  try {
    res = await fetch(`${BASE_URL}${endpoint}`, { ...options, signal: controller.signal })
  } catch (err: any) {
    clearTimeout(timer)
    if (err?.name === 'AbortError') throw new ApiError('Request timed out. Please check your connection.')
    throw new ApiError(err?.message ?? 'Network error. Please check your connection.')
  }
  clearTimeout(timer)
  const data = await res.json()
  if (!data.success) {
    const msg: string = data.message || 'Something went wrong. Please try again.'
    const errorCode: string | undefined = data.error_code
    const hasSession = !!(await AsyncStorage.getItem('meri_diet_token'))
    if (/invalid or expired token/i.test(msg) || (res.status === 401 && hasSession)) {
      await AsyncStorage.multiRemove(['meri_diet_token', 'meri_diet_user'])
      _onSessionExpired?.()
      throw new ApiError('Session expired. Please log in again.', 'SESSION_EXPIRED')
    }
    throw new ApiError(msg, errorCode)
  }
  return data as T
}

const apiClient = {
  async apiGet<T>(endpoint: string) {
    const headers = await getHeaders()
    return request<T>(endpoint, { method: 'GET', headers })
  },

  async apiPost<T>(endpoint: string, body?: unknown) {
    const headers = await getHeaders()
    return request<T>(endpoint, {
      method: 'POST',
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  },

  async apiPut<T>(endpoint: string, body?: unknown) {
    const headers = await getHeaders()
    return request<T>(endpoint, {
      method: 'PUT',
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  },

  async apiPatch<T>(endpoint: string, body?: unknown) {
    const headers = await getHeaders()
    return request<T>(endpoint, {
      method: 'PATCH',
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  },

  async apiDelete<T>(endpoint: string, body?: unknown) {
    const headers = await getHeaders()
    return request<T>(endpoint, {
      method: 'DELETE',
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  },

  async apiPostForm<T>(endpoint: string, formData: FormData) {
    const headers = await getAuthOnlyHeaders()
    return request<T>(endpoint, { method: 'POST', headers, body: formData })
  },
}

export default apiClient
