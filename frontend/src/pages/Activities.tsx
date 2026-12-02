import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useActivities, useCreateActivity } from '@/hooks/useActivities'
import { ACTIVITY_TYPES, activityTypeLabel } from '@/lib/types'
import type { ActivityType } from '@/lib/types'
import { errorMessage } from '@/lib/http'
import { useToast } from '@/lib/toast-context'
import { PageControls } from '@/components/PageControls'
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

function defaultStartTime() {
  const date = new Date()
  date.setSeconds(0, 0)
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16)
}

export function ActivitiesPage() {
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<ActivityType>('RUNNING')
  const [duration, setDuration] = useState('30')
  const [calories, setCalories] = useState('')
  const [startTime, setStartTime] = useState(defaultStartTime)
  const [formError, setFormError] = useState('')

  const activities = useActivities(page, PAGE_SIZE)
  const createActivity = useCreateActivity()
  const { toast } = useToast()

  const items = activities.data?.content ?? []
  const totalPages = activities.data?.totalPages ?? 0
  const totalElements = activities.data?.totalElements ?? 0

  function resetForm() {
    setType('RUNNING')
    setDuration('30')
    setCalories('')
    setStartTime(defaultStartTime())
    setFormError('')
  }

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (next) resetForm()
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
          toast({ title: 'Activity logged', description: 'Your workout was saved.', variant: 'success' })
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
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Activities</h1>
          <p className="text-sm text-muted-foreground">Your workout history.</p>
        </div>
        <Button onClick={() => handleOpenChange(true)}>
          <Plus className="size-4" />
          Log activity
        </Button>
      </div>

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

      <Card>
        <CardContent className="space-y-4">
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
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-14" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-14" /></TableCell>
                    <TableCell><Skeleton className="ml-auto h-4 w-10" /></TableCell>
                  </TableRow>
                ))
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                    No activities yet. Log your first workout to see it here.
                  </TableCell>
                </TableRow>
              ) : (
                items.map((activity) => (
                  <TableRow key={activity.id}>
                    <TableCell className="font-medium">{activityTypeLabel(activity.type)}</TableCell>
                    <TableCell>{new Date(activity.startTime).toLocaleString()}</TableCell>
                    <TableCell>{activity.duration} min</TableCell>
                    <TableCell>{activity.caloriesBurned ?? 0} kcal</TableCell>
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

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Log activity</DialogTitle>
            <DialogDescription>Record a workout to get AI feedback.</DialogDescription>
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
