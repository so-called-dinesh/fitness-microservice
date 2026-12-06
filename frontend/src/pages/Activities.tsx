import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import { useActivities, useCreateActivity } from '@/hooks/useActivities'
import { ACTIVITY_TYPES, activityTypeLabel } from '@/lib/types'
import type { ActivityType } from '@/lib/types'
import { activityColor } from '@/lib/activity-style'
import { errorMessage } from '@/lib/http'
import { useToast } from '@/lib/toast-context'
import { PageControls } from '@/components/PageControls'
import { PageHeader } from '@/components/PageHeader'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

const PAGE_SIZE = 10

type TypeFilter = 'ALL' | ActivityType
type SortKey = 'newest' | 'oldest' | 'duration' | 'calories'

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'duration', label: 'Longest duration' },
  { value: 'calories', label: 'Most calories' },
]

function defaultStartTime() {
  const date = new Date()
  date.setSeconds(0, 0)
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16)
}

export function ActivitiesPage() {
  const [page, setPage] = useState(0)
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL')
  const [sort, setSort] = useState<SortKey>('newest')
  const [type, setType] = useState<ActivityType>('RUNNING')
  const [duration, setDuration] = useState('30')
  const [calories, setCalories] = useState('')
  const [startTime, setStartTime] = useState(defaultStartTime)
  const [formError, setFormError] = useState('')

  const [searchParams, setSearchParams] = useSearchParams()
  const open = searchParams.get('log') === '1'

  const activities = useActivities(page, PAGE_SIZE)
  const createActivity = useCreateActivity()
  const { toast } = useToast()

  const items = activities.data?.content ?? []
  const totalPages = activities.data?.totalPages ?? 0
  const totalElements = activities.data?.totalElements ?? 0

  const needle = query.trim().toLowerCase()
  const filtered = items
    .filter((activity) => {
      if (typeFilter !== 'ALL' && activity.type !== typeFilter) return false
      if (!needle) return true
      const haystack =
        `${activityTypeLabel(activity.type)} ${activity.duration} ${activity.caloriesBurned ?? ''} ` +
        new Date(activity.startTime).toLocaleString()
      return haystack.toLowerCase().includes(needle)
    })
    .sort((a, b) => {
      switch (sort) {
        case 'oldest':
          return new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
        case 'duration':
          return b.duration - a.duration
        case 'calories':
          return (b.caloriesBurned ?? 0) - (a.caloriesBurned ?? 0)
        default:
          return new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
      }
    })

  const filteredMinutes = filtered.reduce((sum, activity) => sum + activity.duration, 0)
  const filteredCalories = filtered.reduce(
    (sum, activity) => sum + (activity.caloriesBurned ?? 0),
    0,
  )
  const hasFilters = query.trim().length > 0 || typeFilter !== 'ALL'

  function resetForm() {
    setType('RUNNING')
    setDuration('30')
    setCalories('')
    setStartTime(defaultStartTime())
    setFormError('')
  }

  function setOpen(next: boolean) {
    const params = new URLSearchParams(searchParams)
    if (next) {
      params.set('log', '1')
    } else {
      params.delete('log')
      resetForm()
    }
    setSearchParams(params, { replace: true })
  }

  function clearFilters() {
    setQuery('')
    setTypeFilter('ALL')
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsedDuration = Number(duration)
    if (!Number.isFinite(parsedDuration) || parsedDuration < 1) {
      setFormError('Duration must be at least 1 minute.')
      return
    }
    if (!startTime) {
      setFormError('Start time is required.')
      return
    }
    const parsedCalories = calories === '' ? undefined : Number(calories)
    if (parsedCalories !== undefined && (!Number.isFinite(parsedCalories) || parsedCalories < 0)) {
      setFormError('Calories burned cannot be negative.')
      return
    }
    setFormError('')

    createActivity.mutate(
      {
        type,
        duration: parsedDuration,
        caloriesBurned: parsedCalories,
        startTime,
      },
      {
        onSuccess: () => {
          toast({
            title: 'Activity logged',
            description: 'Your workout was saved to PulseGrid.',
            variant: 'success',
          })
          setOpen(false)
          setPage(0)
        },
        onError: (error) => {
          toast({
            title: 'Could not log activity',
            description: errorMessage(error),
            variant: 'error',
          })
        },
      },
    )
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        eyebrow="Training log"
        title="Activities"
        description="Everything you have logged, searchable and sortable. New sessions feed the signal."
      >
        <Button onClick={() => setOpen(true)}>
          <Plus className="size-4" />
          Log activity
        </Button>
      </PageHeader>

      {activities.isError && (
        <Alert variant="destructive">
          <AlertTitle>Could not load activities</AlertTitle>
          <AlertDescription>
            {errorMessage(activities.error)}{' '}
            <button type="button" className="underline" onClick={() => void activities.refetch()}>
              Retry
            </button>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-card/60 px-3 py-2.5">
          <p className="eyebrow">Total sessions</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums">{totalElements}</p>
        </div>
        <div className="rounded-lg border border-border bg-card/60 px-3 py-2.5">
          <p className="eyebrow">Showing minutes</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums">
            {filteredMinutes}
            <span className="ml-1 text-xs font-normal text-muted-foreground">min</span>
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card/60 px-3 py-2.5">
          <p className="eyebrow">Showing burn</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums">
            {filteredCalories}
            <span className="ml-1 text-xs font-normal text-muted-foreground">kcal</span>
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search type, date, minutes…"
                aria-label="Search activities"
                className="pl-8"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={typeFilter}
                onValueChange={(value) => setTypeFilter((value as TypeFilter) ?? 'ALL')}
              >
                <SelectTrigger className="w-40" aria-label="Filter by type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All types</SelectItem>
                  {ACTIVITY_TYPES.map((activityType) => (
                    <SelectItem key={activityType} value={activityType}>
                      {activityTypeLabel(activityType)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={sort} onValueChange={(value) => setSort((value as SortKey) ?? 'newest')}>
                <SelectTrigger className="w-44" aria-label="Sort activities">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {filtered.length} of {items.length} on this page
            </span>
            {hasFilters && (
              <button type="button" className="underline hover:text-foreground" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Started</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Calories</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activities.isPending ? (
                Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={`skeleton-${index}`}>
                    <TableCell>
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-40" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-14" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-14" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="ml-auto h-4 w-10" />
                    </TableCell>
                  </TableRow>
                ))
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center">
                    <p className="text-sm font-medium">No activities yet</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Log your first workout to start the signal.
                    </p>
                    <Button className="mt-3" size="sm" onClick={() => setOpen(true)}>
                      <Plus className="size-4" />
                      Log activity
                    </Button>
                  </TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center">
                    <p className="text-sm font-medium">No sessions match those filters</p>
                    <button
                      type="button"
                      className="mt-1 text-xs text-muted-foreground underline hover:text-foreground"
                      onClick={clearFilters}
                    >
                      Clear filters
                    </button>
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((activity) => (
                  <TableRow key={activity.id}>
                    <TableCell className="font-medium">
                      <span className="flex items-center gap-2">
                        <span
                          className="size-2 rounded-full"
                          style={{ backgroundColor: activityColor(activity.type) }}
                        />
                        {activityTypeLabel(activity.type)}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(activity.startTime).toLocaleString()}
                    </TableCell>
                    <TableCell className="font-mono">{activity.duration} min</TableCell>
                    <TableCell className="font-mono text-muted-foreground">
                      {activity.caloriesBurned ?? 0} kcal
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" render={<Link to={`/activities/${activity.id}`} />}>
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          <PageControls
            page={page}
            totalPages={totalPages}
            totalElements={totalElements}
            onPageChange={setPage}
            disabled={activities.isFetching}
          />
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Log activity</DialogTitle>
            <DialogDescription>Record a workout to feed your PulseGrid signal.</DialogDescription>
          </DialogHeader>
          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="activity-type">Type</Label>
              <Select value={type} onValueChange={(value) => setType((value as ActivityType) ?? 'RUNNING')}>
                <SelectTrigger id="activity-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ACTIVITY_TYPES.map((activityType) => (
                    <SelectItem key={activityType} value={activityType}>
                      {activityTypeLabel(activityType)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="activity-duration">Duration (minutes)</Label>
                <Input
                  id="activity-duration"
                  type="number"
                  min={1}
                  value={duration}
                  onChange={(event) => setDuration(event.target.value)}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="activity-calories">Calories burned</Label>
                <Input
                  id="activity-calories"
                  type="number"
                  min={0}
                  placeholder="Optional"
                  value={calories}
                  onChange={(event) => setCalories(event.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="activity-start">Start time</Label>
              <Input
                id="activity-start"
                type="datetime-local"
                value={startTime}
                onChange={(event) => setStartTime(event.target.value)}
                required
              />
            </div>

            {formError && (
              <Alert variant="destructive">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createActivity.isPending}>
                {createActivity.isPending ? 'Saving…' : 'Save activity'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
