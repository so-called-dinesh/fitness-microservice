export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

export const ACTIVITY_TYPES = [
  'RUNNING',
  'WALKING',
  'CYCLING',
  'SWIMMING',
  'WEIGHT_TRAINING',
  'YOGA',
  'HIIT',
  'CARDIO',
  'STRETCHING',
  'SPORTS',
  'ZUMBA',
  'OTHER',
] as const

export type ActivityType = (typeof ACTIVITY_TYPES)[number]

export interface Activity {
  id: string
  userId: string
  type: ActivityType
  duration: number
  caloriesBurned?: number | null
  startTime: string
  additionalMetrics?: Record<string, unknown> | null
  createdAt?: string
  updatedAt?: string
}

export interface ActivityRequest {
  type: ActivityType
  duration: number
  caloriesBurned?: number
  startTime: string
  additionalMetrics?: Record<string, unknown>
}

export interface Recommendation {
  id: string
  activityId: string
  userId: string
  type: string
  recommendation: string
  improvements?: string[] | null
  suggestions?: string[] | null
  safety?: string[] | null
  rawResponse?: string | null
  error?: string | null
  createdAt?: string
}

export interface User {
  id: string
  keycloakId: string
  email: string
  firstName?: string | null
  lastName?: string | null
  createdAt?: string
  updatedAt?: string
}

export interface RegisterRequest {
  email: string
  keycloakId?: string
  password: string
  firstName?: string
  lastName?: string
}

export interface ApiError {
  type?: string
  title?: string
  status?: number
  detail?: string
  message?: string
  errors?: Record<string, string>
}

export function activityTypeLabel(type: string): string {
  return type
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}
