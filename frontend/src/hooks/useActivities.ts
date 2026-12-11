import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { activitiesApi } from '@/api/activities'
import type { ActivityRequest } from '@/lib/types'

export const activityKeys = {
  all: ['activities'] as const,
  list: (page: number, size: number) => ['activities', 'list', page, size] as const,
  detail: (id: string) => ['activities', 'detail', id] as const,
}

export function useActivities(page = 0, size = 20) {
  return useQuery({
    queryKey: activityKeys.list(page, size),
    queryFn: () => activitiesApi.list({ page, size }),
  })
}

export function useActivity(id: string | undefined) {
  return useQuery({
    queryKey: activityKeys.detail(id ?? ''),
    queryFn: () => activitiesApi.get(id as string),
    enabled: Boolean(id),
  })
}

export function useCreateActivity() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (request: ActivityRequest) => activitiesApi.create(request),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: activityKeys.all })
    },
  })
}
