import { useAuth } from '@/auth/auth-context'
import { useCurrentUser } from '@/hooks/useUser'
import { errorMessage } from '@/lib/http'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 border-b py-2 last:border-b-0 sm:flex-row sm:justify-between sm:gap-4">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium break-all">{value}</span>
    </div>
  )
}

export function ProfilePage() {
  const { username } = useAuth()
  const user = useCurrentUser()

  const fullName =
    [user.data?.firstName, user.data?.lastName].filter(Boolean).join(' ') || username

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
        <p className="text-sm text-muted-foreground">Your FitFlow account.</p>
      </div>

      {user.isError && (
        <Alert variant="destructive">
          <AlertTitle>Could not load profile</AlertTitle>
          <AlertDescription>
            {errorMessage(user.error)}{' '}
            <button type="button" className="underline" onClick={() => void user.refetch()}>
              Retry
            </button>
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{user.isPending ? 'Loading profile…' : fullName}</CardTitle>
        </CardHeader>
        <CardContent>
          {user.isPending ? (
            <div className="space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ) : user.data ? (
            <div className="flex flex-col">
              <ProfileRow label="Email" value={user.data.email} />
              <ProfileRow label="First name" value={user.data.firstName || '—'} />
              <ProfileRow label="Last name" value={user.data.lastName || '—'} />
              <ProfileRow label="Keycloak ID" value={user.data.keycloakId || '—'} />
              <ProfileRow label="User ID" value={user.data.id} />
              {user.data.createdAt && (
                <ProfileRow label="Member since" value={new Date(user.data.createdAt).toLocaleString()} />
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No profile is linked to this account yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
