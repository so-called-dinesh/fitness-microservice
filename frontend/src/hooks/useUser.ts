import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { usersApi } from '@/api/users'
import type { RegisterRequest } from '@/lib/types'

export const userKeys = {
  all: ['users'] as const,
  me: ['users', 'me'] as const,
  detail: (id: string) => ['users', 'detail', id] as const,
}

export function useCurrentUser(enabled = true) {
  return useQuery({
    queryKey: userKeys.me,
    queryFn: usersApi.getMe,
    enabled,
    retry: false,
  })
}

export function useRegisterUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (request: RegisterRequest) => usersApi.register(request),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: userKeys.all })
    },
  })
}
