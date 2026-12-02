import { Link, useParams } from 'react-router-dom'
import { useActivity } from '@/hooks/useActivities'
import { useActivityRecommendation } from '@/hooks/useRecommendations'
import { activityTypeLabel } from '@/lib/types'
import { errorMessage, errorStatus } from '@/lib/http'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  )
}

export function ActivityDetailPage() {
  const { id } = useParams<{ id: string }>()
  const activity = useActivity(id)
  const recommendation = useActivityRecommendation(id)

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Activity detail</h1>
          <p className="text-sm text-muted-foreground">Read-only summary of this workout.</p>
        </div>
        <Button render={<Link to="/activities" />} variant="outline" size="sm">
          Back to activities
        </Button>
      </div>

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

      <Card>
        <CardHeader>
          <CardTitle>Workout</CardTitle>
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
            <>
              <div className="flex items-center gap-2">
                <Badge variant="secondary">{activityTypeLabel(activity.data.type)}</Badge>
                <span className="text-xs text-muted-foreground">ID {activity.data.id}</span>
              </div>
              <div className="grid gap-2 pt-1">
                <DetailRow label="Started" value={new Date(activity.data.startTime).toLocaleString()} />
                <DetailRow label="Duration" value={`${activity.data.duration} min`} />
                <DetailRow label="Calories burned" value={`${activity.data.caloriesBurned ?? 0} kcal`} />
                {activity.data.createdAt && (
                  <DetailRow label="Recorded" value={new Date(activity.data.createdAt).toLocaleString()} />
                )}
                {activity.data.additionalMetrics &&
                  Object.entries(activity.data.additionalMetrics).map(([key, value]) => (
                    <DetailRow key={key} label={key} value={String(value)} />
                  ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Activity not found.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>AI recommendation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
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
              <p className="text-sm">{recommendation.data.recommendation}</p>
              {recommendation.data.improvements && recommendation.data.improvements.length > 0 && (
                <div>
                  <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    Improvements
                  </p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                    {recommendation.data.improvements.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              {recommendation.data.suggestions && recommendation.data.suggestions.length > 0 && (
                <div>
                  <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    Suggestions
                  </p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                    {recommendation.data.suggestions.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              {recommendation.data.safety && recommendation.data.safety.length > 0 && (
                <div>
                  <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Safety</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                    {recommendation.data.safety.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
