import { http } from '@/lib/http'
import type { PageResponse, Recommendation } from '@/lib/types'
import type { PageParams } from '@/api/activities'

export const recommendationsApi = {
  async list({ page = 0, size = 20 }: PageParams = {}): Promise<PageResponse<Recommendation>> {
    const { data } = await http.get<PageResponse<Recommendation>>('/api/recommendations', {
      params: { page, size },
    })
    return data
  },

  async listForUser(userId: string, { page = 0, size = 20 }: PageParams = {}): Promise<PageResponse<Recommendation>> {
    const { data } = await http.get<PageResponse<Recommendation>>(`/api/recommendations/user/${userId}`, {
      params: { page, size },
    })
    return data
  },

  async getForActivity(activityId: string): Promise<Recommendation> {
    const { data } = await http.get<Recommendation>(`/api/recommendations/activity/${activityId}`)
    return data
  },

  async generateForActivity(activityId: string, apiKey: string): Promise<Recommendation> {
    const { data } = await http.post<Recommendation>(
      `/api/recommendations/activity/${activityId}/generate`,
      undefined,
      { headers: { 'X-Gemini-Api-Key': apiKey } },
    )
    return data
  },

  async validateKey(apiKey: string): Promise<{ valid: boolean }> {
    const { data } = await http.post<{ valid: boolean }>('/api/recommendations/validate-key', undefined, {
      headers: { 'X-Gemini-Api-Key': apiKey },
    })
    return data
  },
}
