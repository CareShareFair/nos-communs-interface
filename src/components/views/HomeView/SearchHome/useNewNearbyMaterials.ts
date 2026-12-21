import { useQuery } from '@apollo/client/react'
import { useCallback, useMemo } from 'react'

import { useAuth } from '@/auth/useAuth'
import { circleSeats } from '@/components/molecules/Map/seats/circleSeats'
import { FOR_ME } from '@/components/views/pooling/Search/v2/searchParams'
import { useRefetchOnChange } from '@/components/views/pooling/Search/v2/searchRequest'
import { useApolloRequestContext } from '@/contexts/GraphqlContextIriOverrideContext'
import {
  SearchContextBar_CircleNetworksDocument,
  SearchHomeLatestMaterialsDocument,
  SearchHomeNewNearbyDocument,
} from '@/graphql/api/generated'

import {
  hasPosition,
  type NearbyOrigin,
  nearbyOrigin,
  NEW_MATERIALS_LIMIT,
  toNewNearbyVariables,
} from './newNearby'
import type { SearchHomeCardMaterial } from './SearchHomeMaterialCard'

type Options = {
  /** I have an active membership: the search API has something to search. */
  isMember: boolean
  /** `FOR_ME` or the slug of the circle searched for. */
  forWho: string
  /** Context header of the search (prices and scope are those of `forWho`). */
  requestContextIri: string | null
}

export type NewMaterials = {
  /**
   * `nearby`: published this month near the origin; `communities`: the latest materials of my
   * communities (no origin known, or nothing new near it); `latest`: the latest materials
   * without any membership.
   */
  kind: 'nearby' | 'communities' | 'latest'
  /** Where "near" is measured from, null unless `kind` is `nearby`. */
  origin: NearbyOrigin | null
  materials: SearchHomeCardMaterial[]
  loading: boolean
  /** Neither the circle searched for has a seat nor I have a position: ask for my address. */
  askAddress: boolean
}

const nodesOf = <T>(
  edges: ReadonlyArray<{ node?: T | null } | null> | null | undefined
): T[] =>
  (edges ?? []).map((edge) => edge?.node).filter((node): node is T => !!node)

/**
 * Materials of the "new" section of the connected home (US-25). Near the seat of the circle
 * searched for, else near my position: the newest published this month within 30 km, with the
 * context header and `no-cache` like the search. Without an origin, or when nothing is new near
 * it, the latest materials of my communities (the plain `materials` collection) instead.
 */
export const useNewNearbyMaterials = ({
  isMember,
  forWho,
  requestContextIri,
}: Options): NewMaterials => {
  const { user } = useAuth()

  // Seats of my communities, from the query the search context bar runs too (cache first).
  const needsSeat = isMember && forWho !== FOR_ME
  const seatsQuery = useQuery(SearchContextBar_CircleNetworksDocument, {
    fetchPolicy: 'cache-first',
    skip: !needsSeat,
  })
  const seatSlugs = useMemo(
    () =>
      new Set(
        circleSeats(
          (seatsQuery.data?.currentUser?.circleMemberships?.edges ?? []).map(
            (edge) => edge?.node?.circle
          )
        ).flatMap((seat) => (seat.slug ? [seat.slug] : []))
      ),
    [seatsQuery.data]
  )
  const originPending = needsSeat && seatsQuery.loading && !seatsQuery.data

  const myPosition = hasPosition(user ?? null)
  const origin = useMemo(
    () =>
      isMember && !originPending
        ? nearbyOrigin({ forWho, seatSlugs, hasMyPosition: myPosition })
        : null,
    [isMember, originPending, forWho, seatSlugs, myPosition]
  )
  // The day of `publishedSince` is read again only when the origin changes.
  const variables = useMemo(
    () => (origin ? toNewNearbyVariables(origin) : undefined),
    [origin]
  )
  const requestContext = useApolloRequestContext(requestContextIri)
  const nearbyQuery = useQuery(SearchHomeNewNearbyDocument, {
    variables,
    context: requestContext,
    fetchPolicy: 'no-cache',
    skip: !variables,
  })
  // Another circle searched for may keep the same origin (no seat: my position) but not the
  // same prices nor scope: the header is not a variable, so ask again.
  const { refetch } = nearbyQuery
  const refetchNearby = useCallback(
    () => (variables ? refetch() : Promise.resolve()),
    [variables, refetch]
  )
  useRefetchOnChange(requestContextIri, refetchNearby)
  const nearby = useMemo(
    () => nodesOf(nearbyQuery.data?.searchMaterials?.edges),
    [nearbyQuery.data]
  )
  const nearbyDone =
    !!variables &&
    !nearbyQuery.loading &&
    (!!nearbyQuery.data || !!nearbyQuery.error)
  const showNearby = !!variables && (!nearbyDone || nearby.length > 0)

  // Not the former home's `HomeLastMaterials`: its shared card fragment brings the `images` and
  // `instances` connections back, one query per card on the API (COM-283).
  // Nos Communs : mes propres objets ne sont pas des « nouveautés » pour moi (la recherche
  // « près de chez vous » les exclut déjà) ; on en demande plus pour en garder assez.
  const latestQuery = useQuery(SearchHomeLatestMaterialsDocument, {
    variables: { first: NEW_MATERIALS_LIMIT * 2 },
    skip: originPending || showNearby,
  })
  const mySlug = user?.slug ?? null
  const latest = useMemo(
    () =>
      nodesOf(
        latestQuery.data?.materials?.edges ??
          latestQuery.previousData?.materials?.edges
      )
        .filter(
          (material) => !mySlug || material.mainOwnershipUser?.slug !== mySlug
        )
        .slice(0, NEW_MATERIALS_LIMIT),
    [latestQuery.data, latestQuery.previousData, mySlug]
  )

  if (showNearby) {
    return {
      kind: 'nearby',
      origin,
      materials: nearby,
      loading: !nearbyDone,
      askAddress: false,
    }
  }

  return {
    kind: isMember ? 'communities' : 'latest',
    origin: null,
    materials: latest,
    loading: originPending || latestQuery.loading,
    askAddress: isMember && !originPending && !origin,
  }
}
