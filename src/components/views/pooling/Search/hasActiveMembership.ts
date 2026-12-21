import type { useAuth } from '@/auth/useAuth'

type AuthUser = ReturnType<typeof useAuth>['user']

/**
 * Whether the viewer has an active ('ok') community membership: only such members get the
 * new search on `/pooling`, whatever the `new-search` flag says.
 */
export const hasActiveMembership = (user: AuthUser): boolean =>
  !!user?.circleMemberships?.edges?.some((edge) => edge?.node?.status === 'ok')
