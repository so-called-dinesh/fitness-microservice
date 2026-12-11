import { useEffect, useRef } from 'react'
import { useAuth } from '@/auth/auth-context'
import { useCurrentUser, useRegisterUser } from '@/hooks/useUser'
import { errorMessage, errorStatus } from '@/lib/http'
import { useToast } from '@/lib/toast-context'

export function useEnsureUser() {
  const { authenticated, tokenParsed } = useAuth()
  const currentUser = useCurrentUser(authenticated)
  const register = useRegisterUser()
  const { toast } = useToast()
  const attempted = useRef(false)

  useEffect(() => {
    if (!authenticated || attempted.current || !currentUser.isError) return
    if (errorStatus(currentUser.error) !== 404) return

    const email = tokenParsed?.email as string | undefined
    const keycloakId = tokenParsed?.sub

    if (!email || !keycloakId) {
      attempted.current = true
      toast({
        title: 'Profile incomplete',
        description: 'Your token is missing an email claim, so a fitness profile could not be created.',
        variant: 'error',
      })
      return
    }

    attempted.current = true
    register.mutate(
      {
        email,
        keycloakId,
        password: `kc-${keycloakId.slice(0, 8)}-${crypto.randomUUID()}`,
        firstName: tokenParsed?.given_name as string | undefined,
        lastName: tokenParsed?.family_name as string | undefined,
      },
      {
        onSuccess: () => {
          toast({ title: 'Profile created', description: 'Welcome to PulseGrid!', variant: 'success' })
        },
        onError: (error) => {
          toast({
            title: 'Could not create profile',
            description: errorMessage(error),
            variant: 'error',
          })
        },
      },
    )
  }, [authenticated, currentUser.isError, currentUser.error, tokenParsed, register, toast])

  return currentUser
}
