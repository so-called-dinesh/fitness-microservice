import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Sparkles } from 'lucide-react'
import { useAuth } from '@/auth/auth-context'
import { useRecommendations, useGenerateRecommendation } from '@/hooks/useRecommendations'
import { useToast } from '@/lib/toast-context'
import { getGeminiKey } from '@/lib/gemini-key'
import { activityColor } from '@/lib/activity-style'
import { activityTypeLabel } from '@/lib/types'
import type { Recommendation } from '@/lib/types'
import { errorMessage } from '@/lib/http'
import { RawResponse } from '@/components/RawResponse'
import { PageControls } from '@/components/PageControls'
import { PageHeader } from '@/components/PageHeader'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'

const PAGE_SIZE = 10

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

function RecommendationCard({ item, index }: { item: Recommendation; index: number }) {
  const { userId } = useAuth()
  const { toast } = useToast()
  const geminiKey = getGeminiKey(userId)
  const generate = useGenerateRecommendation(item.activityId)
  const accent = activityColor(item.type)

  const regenerate = () => {
    generate.mutate(geminiKey, {
      onSuccess: () => toast({ title: 'Recommendation updated', variant: 'success' }),
      onError: (error) =>
        toast({
          title: 'Could not regenerate recommendation',
          description: errorMessage(error),
          variant: 'error',
        }),
    })
  }

  return (
    <Card className="relative overflow-hidden">
      <span className="absolute inset-y-0 left-0 w-0.5" style={{ backgroundColor: accent }} />
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="gap-1.5">
            <span className="size-1.5 rounded-full" style={{ backgroundColor: accent }} />
            {activityTypeLabel(item.type)}
          </Badge>
          <span className="font-mono text-[11px] tracking-wide text-muted-foreground">
            INSIGHT {String(index + 1).padStart(2, '0')}
          </span>
          {item.createdAt && (
            <span className="text-xs text-muted-foreground">
              · {new Date(item.createdAt).toLocaleString()}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {geminiKey && (
            <Button variant="outline" size="sm" onClick={regenerate} disabled={generate.isPending}>
              {generate.isPending ? 'Regenerating…' : 'Regenerate'}
            </Button>
          )}
          <Button variant="ghost" size="sm" render={<Link to={`/activities/${item.activityId}`} />}>
            View activity
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {item.error && (
          <Alert variant="destructive">
            <AlertTitle>AI reported an error</AlertTitle>
            <AlertDescription>{item.error}</AlertDescription>
          </Alert>
        )}
        <p className="text-sm text-pretty">{item.recommendation}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <BulletSection title="Improvements" items={item.improvements} />
          <BulletSection title="Suggestions" items={item.suggestions} />
        </div>
        <BulletSection title="Safety" items={item.safety} />
        <RawResponse rawResponse={item.rawResponse} />
      </CardContent>
    </Card>
  )
}

export function RecommendationsPage() {
  const [page, setPage] = useState(0)
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const recommendations = useRecommendations(page, PAGE_SIZE)

  const items = recommendations.data?.content ?? []
  const totalPages = recommendations.data?.totalPages ?? 0
  const totalElements = recommendations.data?.totalElements ?? 0

  const typeOptions = [...new Set(items.map((item) => item.type))]
  const needle = query.trim().toLowerCase()
  const filtered = items.filter((item) => {
    if (typeFilter !== 'ALL' && item.type !== typeFilter) return false
    if (!needle) return true
    const haystack =
      `${activityTypeLabel(item.type)} ${item.recommendation} ` +
      `${(item.improvements ?? []).join(' ')} ${(item.suggestions ?? []).join(' ')}`
    return haystack.toLowerCase().includes(needle)
  })
  const hasFilters = needle.length > 0 || typeFilter !== 'ALL'

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader
        eyebrow="AI insights"
        title="Recommendations"
        description="Feedback generated from your sessions. Search the archive, regenerate an insight, or open the workout behind it."
      />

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

      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-card/60 px-3 py-2.5">
          <p className="eyebrow">Total insights</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums">{totalElements}</p>
        </div>
        <div className="rounded-lg border border-border bg-card/60 px-3 py-2.5">
          <p className="eyebrow">On this page</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums">{filtered.length}</p>
        </div>
        <div className="rounded-lg border border-border bg-card/60 px-3 py-2.5">
          <p className="eyebrow">Disciplines</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums">{typeOptions.length}</p>
        </div>
      </div>

      {!recommendations.isPending && items.length > 0 && (
        <div className="flex flex-col gap-2 rounded-lg border border-border bg-card/60 p-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search insight text…"
              aria-label="Search recommendations"
              className="pl-8"
            />
          </div>
          <Select value={typeFilter} onValueChange={(value) => setTypeFilter(value ?? 'ALL')}>
            <SelectTrigger className="w-full sm:w-44" aria-label="Filter recommendations by type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All types</SelectItem>
              {typeOptions.map((type) => (
                <SelectItem key={type} value={type}>
                  {activityTypeLabel(type)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery('')
                setTypeFilter('ALL')
              }}
            >
              Clear
            </Button>
          )}
        </div>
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
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <span className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
              <Sparkles className="size-5" />
            </span>
            <div>
              <p className="text-sm font-medium">No insights yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Log a session and AI feedback will appear here.
              </p>
            </div>
            <Button size="sm" render={<Link to="/activities?log=1" />}>
              Log activity
            </Button>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-sm font-medium">No insights match those filters</p>
            <button
              type="button"
              className="mt-1 text-xs text-muted-foreground underline hover:text-foreground"
              onClick={() => {
                setQuery('')
                setTypeFilter('ALL')
              }}
            >
              Clear filters
            </button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((item, index) => (
            <RecommendationCard key={item.id} item={item} index={index} />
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
