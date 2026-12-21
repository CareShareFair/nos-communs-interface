import { useQuery } from '@apollo/client/react'
import { useMemo } from 'react'

import {
  type CircleSeat,
  circleSeats,
} from '@/components/molecules/Map/seats/circleSeats'
import { isTenantHost } from '@/config/env'
import { useBranding } from '@/contexts/BrandingContext'
import { SearchContextBar_CircleNetworksDocument } from '@/graphql/api/generated'

/**
 * Seats of my communities, landmarks of the results map. Read from the query the "where"
 * options already ran (cache first): no request of its own. On a dedicated space, only the
 * communities of its network, the ones "where" offers (`buildWhereOptions`): a seat picks its
 * community, and the space never shows nor searches the others.
 */
export const useCircleSeats = (): CircleSeat[] => {
  const { data } = useQuery(SearchContextBar_CircleNetworksDocument, {
    fetchPolicy: 'cache-first',
  })
  // The space's network, as `useSearchContext` locks "where" to it.
  const branding = useBranding()
  const lockedSlug = isTenantHost() ? (branding?.networkSlug ?? null) : null

  return useMemo(
    () =>
      circleSeats(
        (data?.currentUser?.circleMemberships?.edges ?? [])
          .map((edge) => edge?.node?.circle)
          .filter(
            (circle) =>
              !lockedSlug ||
              (circle?.networks?.edges ?? []).some(
                (network) => network?.node?.slug === lockedSlug
              )
          )
      ),
    [data, lockedSlug]
  )
}
