import { useQuery } from '@apollo/client/react'
import { useMemo } from 'react'

import { NavSavedSearchesDocument } from '@/graphql/api/generated'

import { RECENT_SEARCHES_MAX } from './recentSearches'
import type { SavedSearch } from './suggestions'

/**
 * My saved searches (`materialSearchAlerts`, US-17), for the empty field. Fetched when the
 * field asks for them and refreshed from the network each time, so a search saved a moment
 * ago on the results page is proposed right away.
 */
export const useSavedSearches = (enabled: boolean): SavedSearch[] => {
  const { data } = useQuery(NavSavedSearchesDocument, {
    variables: { first: RECENT_SEARCHES_MAX },
    skip: !enabled,
    fetchPolicy: 'cache-and-network',
  })

  return useMemo(
    () =>
      (data?.materialSearchAlerts?.edges ?? []).flatMap((edge) =>
        edge?.node
          ? [
              {
                id: edge.node.id,
                name: edge.node.name ?? '',
                searchUrlQuery: edge.node.searchUrlQuery,
              },
            ]
          : []
      ),
    [data]
  )
}
