import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity as ActivityIcon, Flame, Plus, Sparkles, Timer } from 'lucide-react'
import { useAuth } from '@/auth/auth-context'
import { useActivities } from '@/hooks/useActivities'
import { useRecommendationsForUser } from '@/hooks/useRecommendations'
import { usePreferences } from '@/preferences/preferences-context'
import { activityColor } from '@/lib/activity-style'
import { activityTypeLabel } from '@/lib/types'
import { errorMessage } from '@/lib/http'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { PageHeader } from '@/components/PageHeader'
import { StatCard } from '@/components/StatCard'
import { PulseBars } from '@/components/PulseBars'
import { ProgressRing } from '@/components/ProgressRing'

function startOfDay(date: Date) {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  return copy
}

function dayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

const numberFormat = new Intl.NumberFormat()

export function DashboardPage() {
  const { userId, username } = useAuth()
  const { weeklyGoalMinutes } = usePreferences()
  const [now] = useState(() => new Date())
  const activities = useActivities(0, 50)
  const recommendations = useRecommendationsForUser(userId, 0, 5)

  const items = activities.data?.content ?? []
  const totalSessions = activities.data?.totalElements ?? 0

  const weekStart = startOfDay(now)
  weekStart.setDate(weekStart.getDate() - 6)

  const buckets = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart)
    date.setDate(weekStart.getDate() + index)
    return {
      date,
      key: dayKey(date),
      label: date.toLocaleDateString(undefined, { weekday: 'short' }),
      minutes: 0,
      calories: 0,
      sessions: 0,
    }
  })
  const bucketMap = new Map(buckets.map((bucket) => [bucket.key, bucket]))

  for (const item of items) {
    const bucket = bucketMap.get(dayKey(new Date(item.startTime)))
    if (!bucket) continue
    bucket.minutes += item.duration
    bucket.calories += item.caloriesBurned ?? 0
    bucket.sessions += 1
  }

  const weekMinutes = buckets.reduce((sum, bucket) => sum + bucket.minutes, 0)
  const weekCalories = buckets.reduce((sum, bucket) => sum + bucket.calories, 0)
  const weekSessions = buckets.reduce((sum, bucket) => sum + bucket.sessions, 0)
  const goalProgress = weeklyGoalMinutes > 0 ? weekMinutes / weeklyGoalMinutes : 0
  const goalRemaining = Math.max(0, weeklyGoalMinutes - weekMinutes)

  const activeDays = new Set(items.map((item) => dayKey(new Date(item.startTime))))
  const streakCursor = startOfDay(now)
  if (!activeDays.has(dayKey(streakCursor))) {
    streakCursor.setDate(streakCursor.getDate() - 1)
  }
  let streak = 0
  while (activeDays.has(dayKey(streakCursor))) {
    streak += 1
    streakCursor.setDate(streakCursor.getDate() - 1)
  }

  const mixMap = new Map<string, { minutes: number; sessions: number }>()
  for (const item of items) {
    const entry = mixMap.get(item.type) ?? { minutes: 0, sessions: 0 }
    entry.minutes += item.duration
    entry.sessions += 1
    mixMap.set(item.type, entry)
  }
  const mix = [...mixMap.entries()].sort((a, b) => b[1].minutes - a[1].minutes).slice(0, 5)
  const mixTotal = mix.reduce((sum, [, value]) => sum + value.minutes, 0) || 1

  const recent = items.slice(0, 5)
  const latestInsight = recommendations.data?.content[0]
  const recommendationsCount = recommendations.data?.totalElements ?? 0
  const peak = buckets.reduce((best, bucket) => (bucket.minutes > best.minutes ? bucket : best), buckets[0])
  const peakLabel =
    peak.minutes > 0
      ? `${peak.date.toLocaleDateString(undefined, { weekday: 'long' })} · ${peak.minutes} min`
      : 'No data yet'

  const pulsePoints = buckets.map((bucket) => ({
    label: bucket.label,
    value: bucket.minutes,
    detail: `${bucket.sessions} sessions`,
  }))

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <PageHeader
        eyebrow="Training overview"
        title={`Welcome back, ${username}.`}
        description="Your recent signal, compressed into one view. Log a session, check the trend, adjust the plan."
      >
        <Button variant="outline" size="sm" render={<Link to="/recommendations" />}>
          <Sparkles className="size-4" />
          Insights
        </Button>
        <Button size="sm" render={<Link to="/activities?log=1" />}>
          <Plus className="size-4" />
          Log session
        </Button>
      </PageHeader>

      {activities.isError && (
        <Alert variant="destructive">
          <AlertTitle>Could not load your activity stats</AlertTitle>
          <AlertDescription>{errorMessage(activities.error)}</AlertDescription>
        </Alert>
      )}

      {recommendations.isError && (
        <Alert variant="destructive">
          <AlertTitle>Could not load recommendations</AlertTitle>
          <AlertDescription>{errorMessage(recommendations.error)}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Sessions"
          value={activities.isPending ? '—' : numberFormat.format(totalSessions)}
          hint="Total logged"
          icon={ActivityIcon}
        />
        <StatCard
          label="Last 7 days"
          value={activities.isPending ? '—' : numberFormat.format(weekMinutes)}
          hint={`${weekSessions} sessions · minutes`}
          icon={Timer}
          accent="var(--chart-2)"
        />
        <StatCard
          label="Streak"
          value={`${streak}d`}
          hint={streak > 0 ? 'Keep the chain alive' : 'Log today to start one'}
          icon={Flame}
          accent="var(--chart-3)"
        />
        <StatCard
          label="AI insights"
          value={recommendations.isPending ? '—' : numberFormat.format(recommendationsCount)}
          hint="Generated reads"
          icon={Sparkles}
          accent="var(--chart-5)"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div className="space-y-1">
              <CardTitle>Weekly pulse</CardTitle>
              <CardDescription>Training minutes across the last 7 days</CardDescription>
            </div>
            <span className="font-mono text-xs text-muted-foreground">{weekMinutes} min</span>
          </CardHeader>
          <CardContent>
            {activities.isPending ? (
              <Skeleton className="h-40 w-full" />
            ) : (
              <PulseBars points={pulsePoints} unit="minutes" />
            )}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-[11px] text-muted-foreground">
              <span>Peak day · {peakLabel}</span>
              <span className="font-mono">{numberFormat.format(weekCalories)} kcal this week</span>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader className="space-y-1">
            <CardTitle>Weekly goal</CardTitle>
            <CardDescription>Set the target, then chase it.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <ProgressRing
              value={goalProgress}
              label={`${Math.round(goalProgress * 100)}%`}
              sublabel={`${weekMinutes} / ${weeklyGoalMinutes} min`}
            />
            <p className="text-center text-xs text-muted-foreground text-pretty">
              {goalRemaining > 0
                ? `${goalRemaining} minutes to hit your weekly target.`
                : 'Target cleared. Excellent work.'}
            </p>
            <Button variant="outline" size="sm" render={<Link to="/profile" />}>
              Adjust goal
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHeader className="space-y-1">
            <CardTitle>Activity mix</CardTitle>
            <CardDescription>Minutes by discipline</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {activities.isPending ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, index) => (
                  <Skeleton key={index} className="h-8 w-full" />
                ))}
              </div>
            ) : mix.length === 0 ? (
              <p className="text-sm text-muted-foreground">Log a session to map your mix.</p>
            ) : (
              mix.map(([type, stats]) => (
                <div key={type} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="size-2 shrink-0 rounded-full"
                        style={{ backgroundColor: activityColor(type) }}
                      />
                      <span className="truncate">{activityTypeLabel(type)}</span>
                    </span>
                    <span className="shrink-0 font-mono text-muted-foreground">
                      {stats.minutes} min
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(4, (stats.minutes / mixTotal) * 100)}%`,
                        backgroundColor: activityColor(type),
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>Recent sessions</CardTitle>
            <Button variant="ghost" size="sm" render={<Link to="/activities" />}>
              View all
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {activities.isPending ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-14 w-full" />
                ))}
              </div>
            ) : recent.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center">
                <p className="text-sm font-medium">No sessions yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Log your first workout to start the signal.
                </p>
                <Button className="mt-3" size="sm" render={<Link to="/activities?log=1" />}>
                  <Plus className="size-4" />
                  Log activity
                </Button>
              </div>
            ) : (
              recent.map((item) => (
                <Link
                  key={item.id}
                  to={`/activities/${item.id}`}
                  className="pg-link-row flex items-center justify-between gap-3 px-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: activityColor(item.type) }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{activityTypeLabel(item.type)}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {new Date(item.startTime).toLocaleString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-mono text-sm">{item.duration} min</p>
                    <p className="text-[11px] text-muted-foreground">
                      {item.caloriesBurned ?? 0} kcal
                    </p>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader className="space-y-1">
            <CardTitle>Latest insight</CardTitle>
            <CardDescription>AI read on your training</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recommendations.isPending ? (
              <div className="space-y-2">
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : latestInsight ? (
              <>
                <Badge variant="secondary">{activityTypeLabel(latestInsight.type)}</Badge>
                <p className="line-clamp-6 text-sm text-pretty">{latestInsight.recommendation}</p>
                <Button
                  variant="outline"
                  size="sm"
                  render={<Link to={`/activities/${latestInsight.activityId}`} />}
                >
                  Open activity
                </Button>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Log a session to unlock your first insight.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
