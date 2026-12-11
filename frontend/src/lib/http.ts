import axios from 'axios'
import { clearGuestSession, getGuestAccessToken, hasGuestSession } from '@/auth/guest'
import { keycloak } from '@/auth/keycloak'

export const gatewayUrl = (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:8080'

export const http = axios.create({
  baseURL: gatewayUrl,
  headers: { 'Content-Type': 'application/json' },
})

http.interceptors.request.use(async (config) => {
  if (hasGuestSession()) {
    const guestToken = await getGuestAccessToken()
    if (guestToken) {
      config.headers.Authorization = `Bearer ${guestToken}`
      return config
    }
  }

  if (keycloak.authenticated) {
    try {
      await keycloak.updateToken(30)
    } catch {
      void keycloak.logout()
    }
    if (keycloak.token) {
      config.headers.Authorization = `Bearer ${keycloak.token}`
    }
  }
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      if (hasGuestSession()) {
        clearGuestSession()
        if (window.location.pathname !== '/login') window.location.assign('/login')
      } else if (keycloak.authenticated) {
        void keycloak.logout()
      } else if (window.location.pathname !== '/login') {
        window.location.assign('/login')
      }
    }
    return Promise.reject(error)
  },
)

export function errorStatus(error: unknown): number | undefined {
  if (axios.isAxiosError(error)) {
    return error.response?.status
  }
  return undefined
}

export function errorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { detail?: string; message?: string; title?: string } | undefined
    return data?.detail || data?.message || data?.title || error.message || fallback
  }
  if (error instanceof Error) return error.message
  return fallback
}
