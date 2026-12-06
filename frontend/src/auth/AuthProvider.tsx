import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { KeycloakTokenParsed } from 'keycloak-js'
import { AuthContext } from '@/auth/auth-context'
import type { AuthContextValue } from '@/auth/auth-context'
import {
  clearGuestSession,
  ensureGuestSession,
  loginAsGuest as startGuestSession,
} from '@/auth/guest'
import { keycloak } from '@/auth/keycloak'
import { clearGeminiKey } from '@/lib/gemini-key'

let initPromise: Promise<boolean> | null = null

function ensureKeycloakInit(): Promise<boolean> {
  if (!initPromise) {
    initPromise = keycloak.init({ onLoad: 'check-sso', pkceMethod: 'S256', checkLoginIframe: false })
  }
  return initPromise
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [authenticated, setAuthenticated] = useState(false)
  const [guest, setGuest] = useState(false)
  const [error, setError] = useState('')
  const [tokenParsed, setTokenParsed] = useState<KeycloakTokenParsed | undefined>(keycloak.tokenParsed)

  useEffect(() => {
    let cancelled = false
    let interval: number | undefined

    const start = async () => {
      const guestSession = await ensureGuestSession()
      if (cancelled) return
      if (guestSession) {
        setGuest(true)
        setAuthenticated(true)
        setTokenParsed(guestSession.claims)
        setReady(true)
        return
      }

      keycloak.onTokenExpired = () => {
        void keycloak.updateToken(30).catch(() => keycloak.logout())
      }

      try {
        const loggedIn = await ensureKeycloakInit()
        if (cancelled) return
        setGuest(false)
        setAuthenticated(loggedIn)
        setTokenParsed(keycloak.tokenParsed)
        setReady(true)
      } catch {
        if (cancelled) return
        setError('Could not connect to Keycloak. Start the backend and configure the fitness-app realm.')
        setReady(true)
      }

      interval = window.setInterval(() => {
        if (keycloak.authenticated) {
          void keycloak.updateToken(60).catch(() => keycloak.logout())
        }
      }, 30_000)
    }

    void start()

    return () => {
      cancelled = true
      if (interval !== undefined) window.clearInterval(interval)
    }
  }, [])

  const login = useCallback(() => {
    setError('')
    void ensureKeycloakInit()
      .then(() => keycloak.login())
      .catch(() => setError('Could not connect to Keycloak. Try again in a moment.'))
  }, [])

  const loginAsGuest = useCallback(async () => {
    setError('')
    try {
      const session = await startGuestSession()
      setGuest(true)
      setAuthenticated(true)
      setTokenParsed(session.claims)
      setReady(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start the demo.')
    }
  }, [])

  const logout = useCallback(() => {
    clearGeminiKey(tokenParsed?.sub)
    if (guest) {
      clearGuestSession()
      setGuest(false)
      setAuthenticated(false)
      setTokenParsed(undefined)
      setError('')
      return
    }
    void keycloak.logout()
  }, [guest, tokenParsed?.sub])

  const register = useCallback(() => {
    setError('')
    void ensureKeycloakInit()
      .then(() => keycloak.register())
      .catch(() => setError('Could not connect to Keycloak. Try again in a moment.'))
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      ready,
      authenticated,
      error,
      tokenParsed,
      userId: tokenParsed?.sub,
      username: guest
        ? (tokenParsed?.name as string | undefined) || 'Alex Rivera'
        : (tokenParsed?.preferred_username as string | undefined) ||
          (tokenParsed?.name as string | undefined) ||
          'Athlete',
      guest,
      login,
      loginAsGuest,
      logout,
      register,
    }),
    [ready, authenticated, error, tokenParsed, guest, login, loginAsGuest, logout, register],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
