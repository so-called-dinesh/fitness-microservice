import { describe, expect, it, vi } from 'vitest'
import type { Activity, PageResponse, Recommendation, User } from '@/lib/types'

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }))

vi.mock('@/lib/http', () => ({ http: { get, post } }))

import { activitiesApi } from '@/api/activities'
import { recommendationsApi } from '@/api/recommendations'
import { usersApi } from '@/api/users'

function pageOf<T>(content: T[]): PageResponse<T> {
  return {
    content,
    page: 0,
    size: 20,
    totalElements: content.length,
    totalPages: 1,
    first: true,
    last: true,
  }
}

describe('api clients unwrap PageResponse', () => {
  it('returns the page payload from the activities endpoint', async () => {
    const activity: Activity = {
      id: 'a1',
      userId: 'u1',
      type: 'RUNNING',
      duration: 30,
      startTime: '2026-01-01T10:00:00',
    }
    const page = pageOf([activity])
    get.mockResolvedValue({ data: page })

    const result = await activitiesApi.list({ page: 1, size: 5 })

    expect(result).toBe(page)
    expect(result.content).toEqual([activity])
    expect(get).toHaveBeenCalledWith('/api/activities', { params: { page: 1, size: 5 } })
  })

  it('returns the page payload from the recommendations endpoint', async () => {
    const recommendation: Recommendation = {
      id: 'r1',
      activityId: 'a1',
      userId: 'u1',
      type: 'RUNNING',
      recommendation: 'Keep it up',
    }
    const page = pageOf([recommendation])
    get.mockResolvedValue({ data: page })

    const result = await recommendationsApi.listForUser('u1', { page: 0, size: 10 })

    expect(result.content).toEqual([recommendation])
    expect(get).toHaveBeenCalledWith('/api/recommendations/user/u1', {
      params: { page: 0, size: 10 },
    })
  })

  it('returns the current user profile', async () => {
    const user: User = { id: 'u1', keycloakId: 'k1', email: 'athlete@pulsegrid.dev' }
    get.mockResolvedValue({ data: user })

    const result = await usersApi.getMe()

    expect(result).toBe(user)
    expect(get).toHaveBeenCalledWith('/api/users/me')
  })
})

describe('gemini key requests', () => {
  it('sends the key when generating a recommendation', async () => {
    const recommendation: Recommendation = {
      id: 'r1',
      activityId: 'a1',
      userId: 'u1',
      type: 'RUNNING',
      recommendation: 'Keep it up',
    }
    post.mockResolvedValue({ data: recommendation })

    const result = await recommendationsApi.generateForActivity('a1', 'secret-key')

    expect(result).toBe(recommendation)
    expect(post).toHaveBeenCalledWith('/api/recommendations/activity/a1/generate', undefined, {
      headers: { 'X-Gemini-Api-Key': 'secret-key' },
    })
  })

  it('sends the key when validating it', async () => {
    post.mockResolvedValue({ data: { valid: true } })

    const result = await recommendationsApi.validateKey('secret-key')

    expect(result).toEqual({ valid: true })
    expect(post).toHaveBeenCalledWith('/api/recommendations/validate-key', undefined, {
      headers: { 'X-Gemini-Api-Key': 'secret-key' },
    })
  })
})
