import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { ArrowRight, ShieldCheck, Sparkles } from 'lucide-react'
import { useAuth } from '@/auth/auth-context'
import { LoadingScreen } from '@/components/LoadingScreen'
import { Logo } from '@/components/Logo'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

const highlights = [
  { label: 'Training log', value: 'Every rep' },
  { label: 'AI insights', value: 'On demand' },
  { label: 'Signal', value: 'Always on' },
]

export function LoginPage() {
  const { ready, authenticated, error, login, loginAsGuest, register } = useAuth()
  const [startingDemo, setStartingDemo] = useState(false)

  const handleGuestLogin = async () => {
    setStartingDemo(true)
    try {
      await loginAsGuest()
    } finally {
      setStartingDemo(false)
    }
  }

  if (!ready) {
    return <LoadingScreen label="Connecting to your account…" />
  }

  if (authenticated) {
    return <Navigate to="/" replace />
  }

  return (
    <div className="relative grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden border-r border-border p-10 lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="pointer-events-none absolute -top-24 -left-24 size-96 rounded-full bg-primary/10 blur-3xl" />
        <svg
          viewBox="0 0 600 120"
          className="pointer-events-none absolute inset-x-0 bottom-24 h-32 w-full text-primary/25"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 60h120l24-36 30 72 26-52 20 16h120l24-28 26 56 22-40 18 12h170"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>

        <Logo />

        <div className="relative max-w-xl space-y-6">
          <p className="eyebrow">Performance intelligence</p>
          <h1 className="text-4xl font-semibold tracking-[-0.03em] text-balance xl:text-5xl">
            Every session leaves a signal. PulseGrid turns it into your next move.
          </h1>
          <p className="max-w-md text-sm text-muted-foreground text-pretty">
            Log your training, read the patterns, and get AI-guided adjustments that meet you
            where your fitness actually is.
          </p>
          <div className="grid max-w-md gap-2 sm:grid-cols-3">
            {highlights.map((highlight) => (
              <div key={highlight.label} className="rounded-lg border border-border bg-card/60 p-3">
                <p className="eyebrow">{highlight.label}</p>
                <p className="mt-1.5 text-sm font-medium">{highlight.value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="font-mono tracking-[0.24em] uppercase">Read the signal</span>
          <span className="font-mono">PG / 2026</span>
        </div>
      </section>

      <section className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm space-y-8">
          <div className="lg:hidden">
            <Logo />
          </div>

          <div className="space-y-2">
            <p className="eyebrow">Athlete access</p>
            <h2 className="text-2xl font-semibold tracking-tight">Sign in to PulseGrid</h2>
            <p className="text-sm text-muted-foreground">
              Continue with your PulseGrid Keycloak account.
            </p>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertTitle>Connection problem</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-3">
            <Button className="w-full" size="lg" onClick={login}>
              Sign in
              <ArrowRight className="size-4" />
            </Button>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              <span>New to PulseGrid?</span>
              <span className="h-px flex-1 bg-border" />
            </div>
            <Button variant="outline" className="w-full" size="lg" onClick={register}>
              Create an account
            </Button>
            <div className="flex items-center gap-2 pt-1 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              <span>or</span>
              <span className="h-px flex-1 bg-border" />
            </div>
            <Button
              variant="secondary"
              className="w-full border border-primary/20 bg-primary/10 text-primary hover:bg-primary/15"
              size="lg"
              onClick={handleGuestLogin}
              disabled={startingDemo}
            >
              <Sparkles className="size-4" />
              {startingDemo ? 'Preparing demo…' : 'Explore the demo'}
            </Button>
            <p className="text-center text-[11px] text-muted-foreground">
              No account needed. Opens a pre-loaded athlete profile with sessions, insights, and
              recommendations.
            </p>
          </div>

          <p className="flex items-start gap-2 text-[11px] text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
            Sessions are secured by Keycloak. A Gemini API key stays in this browser and is only
            sent when you request an insight.
          </p>
        </div>
      </section>
    </div>
  )
}
