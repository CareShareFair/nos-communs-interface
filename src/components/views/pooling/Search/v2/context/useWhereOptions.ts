import { useQuery } from '@apollo/client/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'
import { SearchContextBar_CircleNetworksDocument } from '@/graphql/api/generated'

import { type SearchState, WHERE_ALL } from '../searchParams'
import type { SearchFacetsResult } from '../useSearchFacets'
import type { SearchContextState } from './useSearchContext'
import {
  buildWhereOptions,
  type WhereOption,
  whereSelection,
} from './whereOptions'

type AuthUser = ReturnType<typeof useAuth>['user']

/** My active network memberships: "where" before the facets answer, or when degraded. */
const memberNetworks = (user: AuthUser) =>
  (user?.networkMemberships?.edges ?? [])
    .map((edge) => edge?.node)
    .filter((node) => node?.status === 'ok' && node.network?.slug)
    .map((node) => ({ slug: node!.network.slug, name: node!.network.name }))

/** My active communities, same fallback. */
const memberCircles = (user: AuthUser) =>
  (user?.circleMemberships?.edges ?? [])
    .map((edge) => edge?.node)
    .filter((node) => node?.status === 'ok' && node.circle?.slug)
    .map((node) => ({ slug: node!.circle.slug, name: node!.circle.name }))

export type WhereOptionsState = {
  options: WhereOption[]
  /** The single value the context bar shows checked (`whereSelection`). */
  whereValue: string
  /** Display name of an option ("all" is labelled here). */
  nameOf: (option: WhereOption) => string
}

/**
 * "Where" options of the search — all my access, networks → communities — with the counters
 * of the facets when they are known (the "where" facet of the column and of the mobile sheet).
 */
export const useWhereOptions = (
  state: Pick<SearchState, 'in'>,
  { lockedNetwork }: Pick<SearchContextState, 'lockedNetwork'>,
  { facets, total }: Pick<SearchFacetsResult, 'facets' | 'total'>
): WhereOptionsState => {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { data } = useQuery(SearchContextBar_CircleNetworksDocument, {
    fetchPolicy: 'cache-first',
  })

  const circleNetworks = useMemo(() => {
    const map = new Map<string, string[]>()
    for (const edge of data?.currentUser?.circleMemberships?.edges ?? []) {
      const circle = edge?.node?.circle
      if (!circle?.slug) {
        continue
      }
      map.set(
        circle.slug,
        (circle.networks?.edges ?? [])
          .map((network) => network?.node?.slug ?? '')
          .filter(Boolean)
      )
    }
    return map
  }, [data])

  const whereValue = whereSelection(state.in, lockedNetwork)

  const options: WhereOption[] = useMemo(
    () =>
      buildWhereOptions({
        networks: facets?.networks ?? memberNetworks(user),
        circles: facets?.circles ?? memberCircles(user),
        circleNetworks,
        lockedNetwork,
        allCount: whereValue === WHERE_ALL ? total : null,
      }),
    [facets, user, circleNetworks, lockedNetwork, whereValue, total]
  )

  const allName = lockedNetwork
    ? t('pooling.search.v2.context.where.allNetwork', {
        network: lockedNetwork.name,
      })
    : t('pooling.search.v2.context.where.all')
  const nameOf = (option: WhereOption) =>
    option.kind === 'all' ? allName : option.name

  return { options, whereValue, nameOf }
}
