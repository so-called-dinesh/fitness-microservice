import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { recommendationsApi } from '@/api/recommendations'

export const recommendationKeys = {
  all: ['recommendations'] as const,
  list: (page: number, size: number) => ['recommendations', 'list', page, size] as const,
  forUser: (userId: string, page: number, size: number) =>
    ['recommendations', 'user', userId, page, size] as const,
  forActivity: (activityId: string) => ['recommendations', 'activity', activityId] as const,
}

export function useRecommendations(page = 0, size = 20) {
  return useQuery({
    queryKey: recommendationKeys.list(page, size),
    queryFn: () => recommendationsApi.list({ page, size }),
  })
}

export function useRecommendationsForUser(userId: string | undefined, page = 0, size = 20) {
  return useQuery({
    queryKey: recommendationKeys.forUser(userId ?? '', page, size),
    queryFn: () => recommendationsApi.listForUser(userId as string, { page, size }),
    enabled: Boolean(userId),
  })
}

export function useActivityRecommendation(activityId: string | undefined) {
  return useQuery({
    queryKey: recommendationKeys.forActivity(activityId ?? ''),
    queryFn: () => recommendationsApi.getForActivity(activityId as string),
    enabled: Boolean(activityId),
    retry: false,
  })
}

export function useGenerateRecommendation(activityId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (apiKey: string) =>
      recommendationsApi.generateForActivity(activityId as string, apiKey),
    onSuccess: (data) => {
      if (activityId) {
        queryClient.setQueryData(recommendationKeys.forActivity(activityId), data)
      }
      void queryClient.invalidateQueries({ queryKey: recommendationKeys.all })
    },
  })
}
