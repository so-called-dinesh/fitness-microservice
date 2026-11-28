import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function ActivitiesPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Activities</h1>
        <p className="text-sm text-muted-foreground">Your workout history.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Coming next</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            The paginated activity table and logging form are added in the next stage.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
