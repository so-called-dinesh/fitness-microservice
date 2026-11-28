import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/auth/auth-context'
import { LoadingScreen } from '@/components/LoadingScreen'

export function ProtectedRoute() {
  const { ready, authenticated } = useAuth()

  if (!ready) {
    return <LoadingScreen label="Connecting to your account…" />
  }

  if (!authenticated) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}
