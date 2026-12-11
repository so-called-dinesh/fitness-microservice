import { useState } from 'react'
import { Check, Eye, EyeOff, Moon, Sun, Target } from 'lucide-react'
import { useAuth } from '@/auth/auth-context'
import { useCurrentUser } from '@/hooks/useUser'
import { recommendationsApi } from '@/api/recommendations'
import { clearGeminiKey, getGeminiKey, setGeminiKey } from '@/lib/gemini-key'
import { clampWeeklyGoal } from '@/lib/preferences'
import { errorMessage } from '@/lib/http'
import { useToast } from '@/lib/toast-context'
import { usePreferences } from '@/preferences/preferences-context'
import { PageHeader } from '@/components/PageHeader'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-border py-2 last:border-b-0 sm:flex-row sm:justify-between sm:gap-4">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium break-all">{value}</span>
    </div>
  )
}

function maskKey(key: string): string {
  return key.length <= 4 ? '••••' : `••••${key.slice(-4)}`
}

function PreferencesCard() {
  const { theme, setTheme, weeklyGoalMinutes, setWeeklyGoalMinutes } = usePreferences()
  const { toast } = useToast()
  const [goal, setGoal] = useState(String(weeklyGoalMinutes))

  const handleSave = () => {
    const parsed = Number(goal)
    if (!Number.isFinite(parsed) || parsed < 1) {
      toast({ title: 'Enter a valid weekly goal', variant: 'error' })
      return
    }
    const clamped = clampWeeklyGoal(parsed)
    setWeeklyGoalMinutes(clamped)
    setGoal(String(clamped))
    toast({
      title: 'Preferences saved',
      description: `Weekly goal set to ${clamped} minutes.`,
      variant: 'success',
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Preferences</CardTitle>
        <CardDescription>Shape how PulseGrid looks and what it measures.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <p className="eyebrow">Appearance</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={cn(
                'flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors',
                theme === 'dark'
                  ? 'border-primary/50 bg-primary/10 text-foreground'
                  : 'border-border text-muted-foreground hover:bg-muted',
              )}
            >
              <Moon className="size-4" />
              Dark
              {theme === 'dark' && <Check className="ml-auto size-4 text-primary" />}
            </button>
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={cn(
                'flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors',
                theme === 'light'
                  ? 'border-primary/50 bg-primary/10 text-foreground'
                  : 'border-border text-muted-foreground hover:bg-muted',
              )}
            >
              <Sun className="size-4" />
              Light
              {theme === 'light' && <Check className="ml-auto size-4 text-primary" />}
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Target className="size-4 text-muted-foreground" />
            <p className="eyebrow">Weekly training goal</p>
          </div>
          <p className="text-xs text-muted-foreground">
            Drives the goal ring on your dashboard. Currently {weeklyGoalMinutes} minutes per week.
          </p>
          <div className="flex items-end gap-2">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="weekly-goal">Minutes per week</Label>
              <Input
                id="weekly-goal"
                type="number"
                min={30}
                max={2000}
                step={15}
                value={goal}
                onChange={(event) => setGoal(event.target.value)}
              />
            </div>
            <Button type="button" onClick={handleSave}>
              Save
            </Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[90, 150, 240, 360].map((preset) => (
              <Button
                key={preset}
                type="button"
                variant="outline"
                size="xs"
                onClick={() => setGoal(String(preset))}
              >
                {preset} min
              </Button>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function GeminiKeyCard() {
  const { userId } = useAuth()
  const { toast } = useToast()
  const [key, setKey] = useState(() => getGeminiKey(userId))
  const [savedKey, setSavedKey] = useState(() => getGeminiKey(userId))
  const [show, setShow] = useState(false)
  const [testing, setTesting] = useState(false)

  const effectiveKey = key.trim() || savedKey

  const handleSave = () => {
    const trimmed = key.trim()
    if (!trimmed) {
      toast({ title: 'Enter a key first', variant: 'error' })
      return
    }
    setGeminiKey(trimmed, userId)
    setSavedKey(trimmed)
    toast({
      title: 'Gemini key saved',
      description: 'Stored only in this browser.',
      variant: 'success',
    })
  }

  const handleClear = () => {
    clearGeminiKey(userId)
    setKey('')
    setSavedKey('')
    toast({ title: 'Gemini key cleared', variant: 'info' })
  }

  const handleTest = async () => {
    if (!effectiveKey) {
      toast({ title: 'No key to test', variant: 'error' })
      return
    }
    setTesting(true)
    try {
      await recommendationsApi.validateKey(effectiveKey)
      toast({ title: 'Key is valid', variant: 'success' })
    } catch (error) {
      toast({
        title: 'Key validation failed',
        description: errorMessage(error),
        variant: 'error',
      })
    } finally {
      setTesting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Gemini API key</CardTitle>
        <CardDescription>
          Stored only in this browser and sent only when you generate a recommendation. Get a key
          from{' '}
          <a
            href="https://aistudio.google.com/app/apikey"
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            Google AI Studio
          </a>
          .
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="gemini-key">API key</Label>
          <div className="flex items-center gap-2">
            <Input
              id="gemini-key"
              type={show ? 'text' : 'password'}
              value={key}
              placeholder="AIza…"
              autoComplete="off"
              onChange={(event) => setKey(event.target.value)}
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={show ? 'Hide key' : 'Show key'}
              onClick={() => setShow((prev) => !prev)}
            >
              {show ? <EyeOff /> : <Eye />}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {savedKey ? `Saved in this browser: ${maskKey(savedKey)}` : 'No key saved for this account.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={handleSave}>
            Save
          </Button>
          <Button type="button" variant="outline" onClick={handleClear}>
            Clear
          </Button>
          <Button type="button" variant="secondary" onClick={() => void handleTest()} disabled={testing}>
            {testing ? 'Testing…' : 'Test key'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export function ProfilePage() {
  const { username } = useAuth()
  const user = useCurrentUser()

  const fullName = [user.data?.firstName, user.data?.lastName].filter(Boolean).join(' ') || username
  const initials = (fullName || 'PG').trim().slice(0, 2).toUpperCase()

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader
        eyebrow="Athlete profile"
        title={user.isPending ? 'Loading profile…' : fullName}
        description="Your PulseGrid account, preferences, and AI access."
      />

      {user.isError && (
        <Alert variant="destructive">
          <AlertTitle>Could not load profile</AlertTitle>
          <AlertDescription>
            {errorMessage(user.error)}{' '}
            <button type="button" className="underline" onClick={() => void user.refetch()}>
              Retry
            </button>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary font-mono text-sm font-bold text-primary-foreground">
                {initials}
              </span>
              <div className="min-w-0">
                <CardTitle className="truncate">{user.isPending ? 'Loading profile…' : fullName}</CardTitle>
                <CardDescription className="truncate">
                  {user.data?.email ?? 'PulseGrid athlete'}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {user.isPending ? (
                <div className="space-y-3">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ) : user.data ? (
                <div className="flex flex-col">
                  <ProfileRow label="Email" value={user.data.email} />
                  <ProfileRow label="First name" value={user.data.firstName || '—'} />
                  <ProfileRow label="Last name" value={user.data.lastName || '—'} />
                  <ProfileRow label="Keycloak ID" value={user.data.keycloakId || '—'} />
                  <ProfileRow label="User ID" value={user.data.id} />
                  {user.data.createdAt && (
                    <ProfileRow
                      label="Member since"
                      value={new Date(user.data.createdAt).toLocaleString()}
                    />
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No profile is linked to this account yet.
                </p>
              )}
            </CardContent>
          </Card>

          <GeminiKeyCard />
        </div>

        <PreferencesCard />
      </div>
    </div>
  )
}
