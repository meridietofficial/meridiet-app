import apiClient from './client'
import ENDPOINTS from './endpoints'

export type Specialization = {
  value: string
  label: string
  slug: string
  icon: string | null
  image_url: string | null
  count: number
  is_active: boolean
  is_custom: boolean
}

export type DietitianCard = {
  id: number
  full_name: string
  title: string
  avatar_url: string | null
  specialization: string[]
  experience: string
  languages: string[]
  location: string
  availability: 'online' | 'offline'
  appointment_fee: number | null
  appointment_currency: string
  rating: number
  reviews: number
  next_available: string | null
  available_dates: { date: string; slots: string[] }[]
  is_verified: boolean
  is_under_offer: boolean
}

export type DietitianProfile = {
  id: number
  full_name: string
  title: string
  avatar_url: string | null
  gender: string | null
  about: string | null
  location: string
  city: string
  state: string
  experience: string
  specialization: string[]
  languages: string[]
  services: string[]
  education: { degree: string; college: string; year: number }[]
  awards: { title: string; organization?: string; year?: string | number }[]
  slots: Record<string, string[]> | null
  available_dates: { date: string; slots: string[]; booked_slots: string[] }[]
  next_available: string | null
  availability: 'online' | 'offline'
  is_verified: boolean
  is_online: boolean
  rating: number
  reviews: number
  reviewsList: unknown[]
  appointment_fee: number | null
  appointment_currency: string
  is_under_offer: boolean
  consultations: number
  created_at: string
}

export type PaginationMeta = {
  page: number
  limit: number
  total: number
  totalPages: number
}

export type DietitianListParams = {
  search?: string
  specialization?: string
  sort?: 'top_rated' | 'most_reviewed' | 'available_now' | 'experience'
  available_now?: boolean
  gender?: string
  language?: string
  min_fee?: number
  max_fee?: number
  min_years?: number
  max_years?: number
  page?: number
  limit?: number
}

const dietitianApi = {
  list: (params?: DietitianListParams) => {
    const qs = new URLSearchParams()
    if (params?.search)            qs.set('search', params.search)
    if (params?.specialization)    qs.set('specialization', params.specialization)
    if (params?.sort)              qs.set('sort', params.sort)
    if (params?.available_now)     qs.set('available_now', 'true')
    if (params?.gender)            qs.set('gender', params.gender)
    if (params?.language)          qs.set('language', params.language)
    if (params?.min_fee != null)   qs.set('min_fee', String(params.min_fee))
    if (params?.max_fee != null)   qs.set('max_fee', String(params.max_fee))
    if (params?.min_years != null) qs.set('min_years', String(params.min_years))
    if (params?.max_years != null) qs.set('max_years', String(params.max_years))
    if (params?.page)              qs.set('page', String(params.page))
    if (params?.limit)             qs.set('limit', String(params.limit))
    const query = qs.toString()
    return apiClient.apiGet<{ success: true; data: DietitianCard[]; meta: PaginationMeta }>(
      `${ENDPOINTS.dietitian.list}${query ? '?' + query : ''}`
    )
  },

  getProfile: (id: number) =>
    apiClient.apiGet<{ success: true; data: DietitianProfile }>(
      `${ENDPOINTS.dietitian.list}/${id}`
    ),

  myProfile: () =>
    apiClient.apiGet<{ success: true; data: DietitianProfile }>(
      ENDPOINTS.dietitian.profile
    ),

  updateProfile: (body: Partial<DietitianProfile>) =>
    apiClient.apiPut<{ success: true; data: DietitianProfile }>(
      ENDPOINTS.dietitian.profile,
      body
    ),

  setOnlineStatus: (is_online: boolean) =>
    apiClient.apiPatch<{ success: true; message: string }>(
      ENDPOINTS.dietitian.onlineStatus,
      { is_online }
    ),

  specializations: () =>
    apiClient.apiGet<{ success: true; data: Specialization[] }>(
      ENDPOINTS.dietitian.specializations
    ),

  getDietitianReviews: (id: number) =>
    apiClient.apiGet<{ success: true; data: Array<{ rating: number; review: string | null; reviewed_at: string; reviewer_name: string }> }>(
      `${ENDPOINTS.dietitian.list}/${id}/reviews`
    ),
}

export default dietitianApi
