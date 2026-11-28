import { Link, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function ActivityDetailPage() {
  const { id } = useParams<{ id: string }>()

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Activity detail</h1>
          <p className="text-sm text-muted-foreground">Activity {id}</p>
        </div>
        <Button render={<Link to="/activities" />} variant="outline" size="sm">
          Back to activities
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Coming next</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Full activity details and its AI recommendation are added in the next stage.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
