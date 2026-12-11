import { describe, expect, it, vi } from 'vitest'
import { AxiosError } from 'axios'
import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios'

const { updateToken, logout, keycloak, keycloakUrl } = vi.hoisted(() => {
  const updateToken = vi.fn(async () => true)
  const logout = vi.fn(async () => undefined)
  return {
    updateToken,
    logout,
    keycloakUrl: 'http://localhost:8181',
    keycloak: { authenticated: true, token: 'token-123', updateToken, logout },
  }
})

vi.mock('@/auth/keycloak', () => ({ keycloak, keycloakUrl }))

import { http } from '@/lib/http'

function successAdapter(onConfig: (config: InternalAxiosRequestConfig) => void): AxiosAdapter {
  return async (config) => {
    onConfig(config)
    return { data: { ok: true }, status: 200, statusText: 'OK', headers: {}, config }
  }
}

describe('http client', () => {
  it('refreshes the token and attaches the bearer header', async () => {
    let captured: InternalAxiosRequestConfig | undefined
    http.defaults.adapter = successAdapter((config) => {
      captured = config
    })

    await http.get('/api/activities')

    expect(updateToken).toHaveBeenCalledWith(30)
    expect(captured?.headers.get('Authorization')).toBe('Bearer token-123')
  })

  it('logs out when the gateway responds with 401', async () => {
    http.defaults.adapter = async (config) => {
      const response = {
        data: {},
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        config,
      } as AxiosResponse
      throw new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, response)
    }

    await expect(http.get('/api/secure')).rejects.toBeInstanceOf(AxiosError)
    expect(logout).toHaveBeenCalledTimes(1)
  })
})
