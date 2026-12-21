import { useAuth } from '@/auth/useAuth'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { useNewSearchFeatureState } from '@/hooks/featureFlags'

import { hasActiveMembership } from './hasActiveMembership'
import { SearchView } from './SearchView'
import { SearchPage } from './v2/SearchPage'

/**
 * `/pooling`: the new search behind the `new-search` flag, the current `SearchView`
 * otherwise. Only members with an active community get the new page — the anonymous,
 * no-community and pending-membership screens are `SearchView`'s, unchanged, whatever the flag.
 *
 * While a member's flag is still loading, a neutral loader waits for it (bounded by
 * `NEW_SEARCH_FLAG_TIMEOUT_MS`, at most once per page load, never when PostHog is disabled):
 * mounting `SearchView` meanwhile would fire the old query and the old telemetry for the
 * flagged cohort, skewing the old-versus-new comparison.
 */
export const PoolingSearchRoute = () => {
  const newSearch = useNewSearchFeatureState()
  const auth = useAuth()
  const isMember = !auth.loading && hasActiveMembership(auth.user)

  if (isMember && newSearch === true) {
    return <SearchPage />
  }

  if (isMember && newSearch === undefined) {
    return <FullScreenLoader />
  }

  return <SearchView />
}
