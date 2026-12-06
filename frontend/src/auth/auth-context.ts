import { createContext, useContext } from 'react'
import type { KeycloakTokenParsed } from 'keycloak-js'

export interface AuthContextValue {
  ready: boolean
  authenticated: boolean
  error: string
  tokenParsed?: KeycloakTokenParsed
  userId?: string
  username: string
  guest: boolean
  login: () => void
  loginAsGuest: () => Promise<void>
  logout: () => void
  register: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
