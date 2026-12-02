import { Link } from 'react-router-dom'
import { Activity as ActivityIcon, Flame, Timer } from 'lucide-react'
import { useAuth } from '@/auth/auth-context'
import { useActivities } from '@/hooks/useActivities'
import { useRecommendationsForUser } from '@/hooks/useRecommendations'
import { activityTypeLabel } from '@/lib/types'
import { errorMessage } from '@/lib/http'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function DashboardPage() {
  const { userId, username } = useAuth()
  const activities = useActivities(0, 5)
  const recommendations = useRecommendationsForUser(userId, 0, 3)

  const items = activities.data?.content ?? []
  const recentMinutes = items.reduce((sum, item) => sum + item.duration, 0)
  const recentCalories = items.reduce((sum, item) => sum + (item.caloriesBurned ?? 0), 0)

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Your training space
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Welcome back, {username}.</h1>
          <p className="text-sm text-muted-foreground">Track your workouts and review AI feedback.</p>
        </div>
        <Button render={<Link to="/activities" />} variant="outline" size="sm">
          View all activities
        </Button>
      </div>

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

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Activities</CardTitle>
            <ActivityIcon className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {activities.isPending ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-semibold">{activities.data?.totalElements ?? 0}</p>
            )}
            <p className="text-xs text-muted-foreground">Total logged</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Recent time</CardTitle>
            <Timer className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {activities.isPending ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-semibold">
                {recentMinutes} <span className="text-sm font-normal text-muted-foreground">min</span>
              </p>
            )}
            <p className="text-xs text-muted-foreground">Latest 5 workouts</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Recent burn</CardTitle>
            <Flame className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {activities.isPending ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-semibold">
                {recentCalories} <span className="text-sm font-normal text-muted-foreground">kcal</span>
              </p>
            )}
            <p className="text-xs text-muted-foreground">Latest 5 workouts</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent activities</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {activities.isPending ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : items.length === 0 ? (
              <p className="text-sm text-muted-foreground">No activities yet. Log your first workout.</p>
            ) : (
              items.map((item) => (
                <Link
                  key={item.id}
                  to={`/activities/${item.id}`}
                  className="flex items-center justify-between rounded-md border p-3 transition-colors hover:bg-muted"
                >
                  <div>
                    <p className="text-sm font-medium">{activityTypeLabel(item.type)}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(item.startTime).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">{item.duration} min</p>
                    <p className="text-xs text-muted-foreground">{item.caloriesBurned ?? 0} kcal</p>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>AI recommendations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {recommendations.isPending ? (
              <div className="space-y-2">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : (recommendations.data?.content.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground">
                New recommendations appear after you log an activity.
              </p>
            ) : (
              recommendations.data?.content.map((item) => (
                <div key={item.id} className="rounded-md border p-3">
                  <p className="text-xs font-medium text-muted-foreground">{activityTypeLabel(item.type)}</p>
                  <p className="mt-1 text-sm">{item.recommendation}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
