import { http } from '@/lib/http'
import type { RegisterRequest, User } from '@/lib/types'

export const usersApi = {
  async getMe(): Promise<User> {
    const { data } = await http.get<User>('/api/users/me')
    return data
  },

  async getById(id: string): Promise<User> {
    const { data } = await http.get<User>(`/api/users/${id}`)
    return data
  },

  async register(request: RegisterRequest): Promise<User> {
    const { data } = await http.post<User>('/api/users/register', request)
    return data
  },

  async validate(id: string): Promise<boolean> {
    const { data } = await http.get<boolean>(`/api/users/${id}/validate`)
    return data
  },
}
