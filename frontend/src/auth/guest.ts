import type { KeycloakTokenParsed } from 'keycloak-js'
import { keycloakUrl } from '@/auth/keycloak'

const realm = 'fitness-app'
const clientId = 'oauth2-pkce-client'
const storageKey = 'pulsegrid.guest.session'
const tokenUrl = `${keycloakUrl}/realms/${realm}/protocol/openid-connect/token`
const guestUsername = (import.meta.env.VITE_GUEST_USERNAME as string | undefined) || 'guest'
const guestPassword = (import.meta.env.VITE_GUEST_PASSWORD as string | undefined) || 'guest123'

interface TokenResponse {
  access_token: string
  refresh_token?: string
  expires_in?: number
}

export interface GuestSession {
  accessToken: string
  refreshToken: string
  expiresAt: number
  claims: KeycloakTokenParsed
}

let memorySession: GuestSession | null = null
let refreshPromise: Promise<GuestSession | null> | null = null
let sessionVersion = 0

function decodeJwt(token: string): KeycloakTokenParsed {
  const payload = token.split('.')[1]
  if (!payload) throw new Error('Guest session token is invalid.')
  const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
  const binary = atob(padded)
  const json = decodeURIComponent(
    Array.from(binary, (char) => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''),
  )
  return JSON.parse(json) as KeycloakTokenParsed
}

function isGuestSession(value: unknown): value is GuestSession {
  if (!value || typeof value !== 'object') return false
  const session = value as Partial<GuestSession>
  return (
    typeof session.accessToken === 'string' &&
    typeof session.refreshToken === 'string' &&
    typeof session.expiresAt === 'number' &&
    !!session.claims &&
    typeof session.claims === 'object'
  )
}

function readSession(): GuestSession | null {
  try {
    const raw = sessionStorage.getItem(storageKey)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (isGuestSession(parsed)) {
        memorySession = parsed
        return parsed
      }
    }
  } catch {
    return memorySession
  }
  return memorySession
}

function writeSession(session: GuestSession) {
  memorySession = session
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(session))
  } catch {
    memorySession = session
  }
}

async function requestToken(body: Record<string, string>): Promise<TokenResponse> {
  const response = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body),
  })

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as {
      error_description?: string
      error?: string
    } | null
    const detail =
      data?.error_description || data?.error || 'Guest sign-in is unavailable right now.'
    throw new Error(detail)
  }

  return (await response.json()) as TokenResponse
}

function createSession(token: TokenResponse, previousRefreshToken?: string): GuestSession {
  const claims = decodeJwt(token.access_token)
  const expiresAt =
    typeof claims.exp === 'number'
      ? claims.exp * 1000
      : Date.now() + Math.max(30, token.expires_in ?? 60) * 1000

  return {
    accessToken: token.access_token,
    refreshToken: token.refresh_token || previousRefreshToken || '',
    expiresAt,
    claims,
  }
}

export function hasGuestSession(): boolean {
  return readSession() !== null
}

export function clearGuestSession() {
  sessionVersion += 1
  memorySession = null
  try {
    sessionStorage.removeItem(storageKey)
  } catch {
    memorySession = null
  }
}

export async function loginAsGuest(): Promise<GuestSession> {
  clearGuestSession()
  const version = sessionVersion
  const token = await requestToken({
    grant_type: 'password',
    client_id: clientId,
    username: guestUsername,
    password: guestPassword,
    scope: 'openid profile email',
  })
  const session = createSession(token)
  if (version === sessionVersion) {
    writeSession(session)
  }
  return session
}

function refreshGuestSession(existing: GuestSession): Promise<GuestSession | null> {
  if (refreshPromise) return refreshPromise
  if (!existing.refreshToken) {
    clearGuestSession()
    return Promise.resolve(null)
  }

  const version = sessionVersion
  const refreshToken = existing.refreshToken
  refreshPromise = (async () => {
    try {
      const token = await requestToken({
        grant_type: 'refresh_token',
        client_id: clientId,
        refresh_token: refreshToken,
      })
      if (version !== sessionVersion) return null
      const session = createSession(token, refreshToken)
      writeSession(session)
      return session
    } catch {
      if (version === sessionVersion) clearGuestSession()
      return null
    }
  })().finally(() => {
    refreshPromise = null
  })

  return refreshPromise
}

export async function ensureGuestSession(): Promise<GuestSession | null> {
  const session = readSession()
  if (!session) return null
  if (session.expiresAt > Date.now() + 15_000) return session
  return refreshGuestSession(session)
}

export async function getGuestAccessToken(): Promise<string | null> {
  const session = await ensureGuestSession()
  return session?.accessToken ?? null
}
