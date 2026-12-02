import { Navigate } from 'react-router-dom'
import { useAuth } from '@/auth/auth-context'
import { LoadingScreen } from '@/components/LoadingScreen'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function LoginPage() {
  const { ready, authenticated, error, login, register } = useAuth()

  if (!ready) {
    return <LoadingScreen label="Connecting to your account…" />
  }

  if (authenticated) {
    return <Navigate to="/" replace />
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl">Sign in to FitFlow</CardTitle>
          <CardDescription>Continue with your FitFlow Keycloak account.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertTitle>Connection problem</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <Button className="w-full" onClick={login}>
            Sign in
          </Button>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            <span>New to FitFlow?</span>
            <span className="h-px flex-1 bg-border" />
          </div>
          <Button variant="outline" className="w-full" onClick={register}>
            Create an account
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
