import { useCallback, useEffect, useState } from 'react'

import { readRecentSearches, rememberRecentSearch } from './recentSearches'

/**
 * The account's recent searches, read from storage when `active` (the empty field is
 * focused), so what another tab searched meanwhile shows up too.
 */
export const useRecentSearches = (
  accountId: string | null | undefined,
  active: boolean
) => {
  const [recents, setRecents] = useState<string[]>([])

  useEffect(() => {
    if (active) {
      setRecents(readRecentSearches(accountId))
    }
  }, [active, accountId])

  const remember = useCallback(
    (term: string) => setRecents(rememberRecentSearch(accountId, term)),
    [accountId]
  )

  return { recents, remember }
}
