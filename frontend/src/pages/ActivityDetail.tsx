import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useAuth } from '@/auth/auth-context'
import { useActivity } from '@/hooks/useActivities'
import { useActivityRecommendation, useGenerateRecommendation } from '@/hooks/useRecommendations'
import { getGeminiKey } from '@/lib/gemini-key'
import { activityColor } from '@/lib/activity-style'
import { activityTypeLabel } from '@/lib/types'
import { errorMessage, errorStatus } from '@/lib/http'
import { RawResponse } from '@/components/RawResponse'
import { PageHeader } from '@/components/PageHeader'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-border py-2 last:border-b-0 sm:flex-row sm:justify-between sm:gap-4">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  )
}

function Metric({
  label,
  value,
  unit,
  color,
}: {
  label: string
  value: string
  unit?: string
  color?: string
}) {
  return (
    <div className="relative overflow-hidden rounded-xl bg-card p-4 ring-1 ring-foreground/10">
      <span className="absolute inset-y-0 left-0 w-0.5" style={{ backgroundColor: color }} />
      <p className="eyebrow">{label}</p>
      <p className="mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums">
        {value}
        {unit && <span className="ml-1 text-xs font-normal text-muted-foreground">{unit}</span>}
      </p>
    </div>
  )
}

function BulletSection({ title, items }: { title: string; items?: string[] | null }) {
  if (!items || items.length === 0) return null
  return (
    <div>
      <p className="eyebrow">{title}</p>
      <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

export function ActivityDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { userId } = useAuth()
  const activity = useActivity(id)
  const recommendation = useActivityRecommendation(id)
  const generate = useGenerateRecommendation(id)

  const geminiKey = getGeminiKey(userId)
  const hasKey = Boolean(geminiKey)
  const accent = activity.data ? activityColor(activity.data.type) : 'var(--primary)'

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader
        eyebrow="Session detail"
        title={activity.data ? activityTypeLabel(activity.data.type) : 'Activity detail'}
        description={
          activity.data
            ? new Date(activity.data.startTime).toLocaleString()
            : 'A read-only summary of this workout and its AI feedback.'
        }
      >
        <Button render={<Link to="/activities" />} variant="outline" size="sm">
          <ArrowLeft className="size-4" />
          Back to activities
        </Button>
      </PageHeader>

      {activity.isError && (
        <Alert variant="destructive">
          <AlertTitle>Could not load activity</AlertTitle>
          <AlertDescription>
            {errorStatus(activity.error) === 404
              ? 'This activity does not exist or is not yours.'
              : errorMessage(activity.error)}
          </AlertDescription>
        </Alert>
      )}

      {activity.isPending ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-24 w-full" />
          ))}
        </div>
      ) : activity.data ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Metric label="Duration" value={String(activity.data.duration)} unit="min" color={accent} />
          <Metric
            label="Calories"
            value={String(activity.data.caloriesBurned ?? 0)}
            unit="kcal"
            color="var(--chart-3)"
          />
          <Metric
            label="Recorded"
            value={
              activity.data.createdAt
                ? new Date(activity.data.createdAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                  })
                : '—'
            }
            color="var(--chart-2)"
          />
        </div>
      ) : null}

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>Workout</CardTitle>
          {activity.data && (
            <Badge variant="secondary" className="gap-1.5">
              <span className="size-1.5 rounded-full" style={{ backgroundColor: accent }} />
              {activityTypeLabel(activity.data.type)}
            </Badge>
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          {activity.isPending ? (
            <div className="space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ) : activity.data ? (
            <div className="flex flex-col">
              <DetailRow label="Started" value={new Date(activity.data.startTime).toLocaleString()} />
              <DetailRow label="Duration" value={`${activity.data.duration} min`} />
              <DetailRow label="Calories burned" value={`${activity.data.caloriesBurned ?? 0} kcal`} />
              {activity.data.createdAt && (
                <DetailRow label="Recorded" value={new Date(activity.data.createdAt).toLocaleString()} />
              )}
              <DetailRow label="Session ID" value={activity.data.id} />
              {activity.data.additionalMetrics &&
                Object.entries(activity.data.additionalMetrics).map(([key, value]) => (
                  <DetailRow key={key} label={key} value={String(value)} />
                ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Activity not found.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <p className="eyebrow">AI feedback</p>
            <CardTitle>Recommendation</CardTitle>
          </div>
          {id && hasKey && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => generate.mutate(geminiKey)}
              disabled={generate.isPending}
            >
              {generate.isPending
                ? 'Generating…'
                : recommendation.data
                  ? 'Regenerate'
                  : 'Generate insight'}
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          {!hasKey && (
            <p className="text-sm text-muted-foreground">
              Add a Gemini API key in your{' '}
              <Link to="/profile" className="underline">
                profile
              </Link>{' '}
              to generate recommendations on demand.
            </p>
          )}

          {generate.isError && (
            <Alert variant="destructive">
              <AlertTitle>Could not generate recommendation</AlertTitle>
              <AlertDescription>{errorMessage(generate.error)}</AlertDescription>
            </Alert>
          )}

          {recommendation.isPending ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
            </div>
          ) : recommendation.isError ? (
            <p className="text-sm text-muted-foreground">
              {errorStatus(recommendation.error) === 404
                ? 'No recommendation has been generated for this activity yet.'
                : errorMessage(recommendation.error)}
            </p>
          ) : recommendation.data ? (
            <>
              {recommendation.data.error && (
                <Alert variant="destructive">
                  <AlertTitle>AI reported an error</AlertTitle>
                  <AlertDescription>{recommendation.data.error}</AlertDescription>
                </Alert>
              )}
              <p className="text-sm text-pretty">{recommendation.data.recommendation}</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <BulletSection title="Improvements" items={recommendation.data.improvements} />
                <BulletSection title="Suggestions" items={recommendation.data.suggestions} />
              </div>
              <BulletSection title="Safety" items={recommendation.data.safety} />
              <RawResponse rawResponse={recommendation.data.rawResponse} />
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
