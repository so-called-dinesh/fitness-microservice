import { http } from '@/lib/http'
import type { Activity, ActivityRequest, PageResponse } from '@/lib/types'

export interface PageParams {
  page?: number
  size?: number
}

export const activitiesApi = {
  async list({ page = 0, size = 20 }: PageParams = {}): Promise<PageResponse<Activity>> {
    const { data } = await http.get<PageResponse<Activity>>('/api/activities', { params: { page, size } })
    return data
  },

  async get(id: string): Promise<Activity> {
    const { data } = await http.get<Activity>(`/api/activities/${id}`)
    return data
  },

  async create(request: ActivityRequest): Promise<Activity> {
    const { data } = await http.post<Activity>('/api/activities', request)
    return data
  },
}
