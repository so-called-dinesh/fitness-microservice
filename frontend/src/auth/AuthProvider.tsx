import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { KeycloakTokenParsed } from 'keycloak-js'
import { AuthContext } from '@/auth/auth-context'
import type { AuthContextValue } from '@/auth/auth-context'
import { keycloak } from '@/auth/keycloak'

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
  const [error, setError] = useState('')
  const [tokenParsed, setTokenParsed] = useState<KeycloakTokenParsed | undefined>(keycloak.tokenParsed)

  useEffect(() => {
    let cancelled = false

    keycloak.onTokenExpired = () => {
      void keycloak.updateToken(30).catch(() => keycloak.logout())
    }

    ensureKeycloakInit()
      .then((loggedIn) => {
        if (cancelled) return
        setAuthenticated(loggedIn)
        setTokenParsed(keycloak.tokenParsed)
        setReady(true)
      })
      .catch(() => {
        if (cancelled) return
        setError('Could not connect to Keycloak. Start the backend and configure the fitness-app realm.')
        setReady(true)
      })

    const interval = window.setInterval(() => {
      if (keycloak.authenticated) {
        void keycloak.updateToken(60).catch(() => keycloak.logout())
      }
    }, 30_000)

    return () => {
      cancelled = true
      window.clearInterval(interval)
    }
  }, [])

  const login = useCallback(() => {
    void keycloak.login()
  }, [])

  const logout = useCallback(() => {
    void keycloak.logout()
  }, [])

  const register = useCallback(() => {
    void keycloak.register()
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      ready,
      authenticated,
      error,
      tokenParsed,
      userId: tokenParsed?.sub,
      username:
        (tokenParsed?.preferred_username as string | undefined) ||
        (tokenParsed?.name as string | undefined) ||
        'Athlete',
      login,
      logout,
      register,
    }),
    [ready, authenticated, error, tokenParsed, login, logout, register],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
