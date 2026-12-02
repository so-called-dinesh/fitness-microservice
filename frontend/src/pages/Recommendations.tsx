import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useRecommendations } from '@/hooks/useRecommendations'
import { activityTypeLabel } from '@/lib/types'
import { errorMessage } from '@/lib/http'
import { PageControls } from '@/components/PageControls'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

const PAGE_SIZE = 10

function RecommendationList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null
  return (
    <div>
      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{title}</p>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

export function RecommendationsPage() {
  const [page, setPage] = useState(0)
  const recommendations = useRecommendations(page, PAGE_SIZE)

  const items = recommendations.data?.content ?? []
  const totalPages = recommendations.data?.totalPages ?? 0
  const totalElements = recommendations.data?.totalElements ?? 0

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Recommendations</h1>
        <p className="text-sm text-muted-foreground">AI feedback generated from your activities.</p>
      </div>

      {recommendations.isError && (
        <Alert variant="destructive">
          <AlertTitle>Could not load recommendations</AlertTitle>
          <AlertDescription>
            {errorMessage(recommendations.error)}{' '}
            <button type="button" className="underline" onClick={() => void recommendations.refetch()}>
              Retry
            </button>
          </AlertDescription>
        </Alert>
      )}

      {recommendations.isPending ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <Card key={`skeleton-${index}`}>
              <CardHeader>
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No recommendations yet. Log an activity and AI feedback will appear here.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <Card key={item.id}>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{activityTypeLabel(item.type)}</Badge>
                  {item.createdAt && (
                    <span className="text-xs text-muted-foreground">
                      {new Date(item.createdAt).toLocaleString()}
                    </span>
                  )}
                </div>
                <Button variant="ghost" size="sm" render={<Link to={`/activities/${item.activityId}`} />}>
                  View activity
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm">{item.recommendation}</p>
                <RecommendationList title="Improvements" items={item.improvements ?? []} />
                <RecommendationList title="Suggestions" items={item.suggestions ?? []} />
                <RecommendationList title="Safety" items={item.safety ?? []} />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!recommendations.isPending && items.length > 0 && (
        <PageControls
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          onPageChange={setPage}
          disabled={recommendations.isFetching}
        />
      )}
    </div>
  )
}
