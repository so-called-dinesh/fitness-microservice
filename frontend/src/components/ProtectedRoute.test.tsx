import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthContext } from '@/auth/auth-context'
import type { AuthContextValue } from '@/auth/auth-context'
import { ProtectedRoute } from '@/components/ProtectedRoute'

function baseAuth(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    ready: true,
    authenticated: true,
    error: '',
    username: 'Athlete',
    guest: false,
    login: vi.fn(),
    loginAsGuest: vi.fn(async () => undefined),
    logout: vi.fn(),
    register: vi.fn(),
    ...overrides,
  }
}

function renderApp(auth: AuthContextValue) {
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={['/secret']}>
        <Routes>
          <Route path="/login" element={<div>login page</div>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/secret" element={<div>secret area</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

afterEach(cleanup)

describe('ProtectedRoute', () => {
  it('redirects unauthenticated users to the login page', () => {
    renderApp(baseAuth({ authenticated: false }))
    expect(screen.getByText('login page')).toBeTruthy()
  })

  it('shows a loading state until auth is ready', () => {
    renderApp(baseAuth({ ready: false }))
    expect(screen.getByText(/connecting to your account/i)).toBeTruthy()
  })

  it('renders the protected content once authenticated', () => {
    renderApp(baseAuth())
    expect(screen.getByText('secret area')).toBeTruthy()
  })
})
