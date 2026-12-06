import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthContext } from '@/auth/auth-context'
import type { AuthContextValue } from '@/auth/auth-context'
import { LoginPage } from '@/pages/Login'

function authValue(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    ready: true,
    authenticated: false,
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

afterEach(cleanup)

describe('LoginPage', () => {
  it('starts the guest demo from the one-click button', async () => {
    const loginAsGuest = vi.fn(async () => undefined)

    render(
      <AuthContext.Provider value={authValue({ loginAsGuest })}>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    fireEvent.click(screen.getByRole('button', { name: /explore the demo/i }))

    await waitFor(() => expect(loginAsGuest).toHaveBeenCalledTimes(1))
  })
})
