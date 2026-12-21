import { useAuth } from '@/auth/useAuth'
import { WeekStartDay } from '@/graphql/api/generated'

/** Returns 0 for Sunday-first, 1 for Monday-first (default). */
export function useWeekStartDay(): 0 | 1 {
  const { user } = useAuth()
  return user?.settings?.weekStartDay === WeekStartDay.Sunday ? 0 : 1
}
