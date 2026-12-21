import { useAuth } from '@/auth/useAuth'
import { hasActiveMembership } from '@/components/views/pooling/Search/hasActiveMembership'
import { useNewSearchFeature } from '@/hooks/featureFlags'

/**
 * Whether the terms and categories may link to their search. The links carry v2 parameters
 * (`in`, `cat`) that only the new search reads; `/pooling` serves it to members with an active
 * community and the `new-search` flag on (see `PoolingSearchRoute`). Anyone else would land on
 * the old search, which ignores them, so the entries stay plain text.
 */
export const useSearchTrendsLinkable = (): boolean => {
  const newSearch = useNewSearchFeature()
  const auth = useAuth()

  return newSearch && !auth.loading && hasActiveMembership(auth.user)
}
