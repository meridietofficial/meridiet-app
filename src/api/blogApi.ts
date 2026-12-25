import apiClient from './client'
import ENDPOINTS from './endpoints'

export interface BlogBlock {
  type: 'p' | 'h2' | 'h3' | 'list' | 'steps' | 'cta' | 'faq'
  text?: string
  items?: any[]
  variant?: string
  heading?: string
  link?: string
  label?: string
}

export interface BlogSummary {
  slug:            string
  title:           string
  description:     string
  date:            string
  author:          string
  category:        string
  read_time:       string
  cover_image_url: string | null
}

export interface BlogDetail extends BlogSummary {
  content: BlogBlock[]
}

const blogApi = {
  list: () =>
    apiClient.apiGet<{ success: true; data: BlogSummary[] }>(ENDPOINTS.blogs.list),

  getBySlug: (slug: string) =>
    apiClient.apiGet<{ success: true; data: BlogDetail }>(`${ENDPOINTS.blogs.single}/${slug}`),
}

export default blogApi
