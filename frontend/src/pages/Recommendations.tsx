import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function RecommendationsPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Recommendations</h1>
        <p className="text-sm text-muted-foreground">AI feedback generated from your activities.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Coming next</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            The paginated recommendation feed is added in the next stage.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
