import { useQuery } from '@apollo/client/react'
import { useMemo } from 'react'

import {
  SearchMaterialFacetsV2Document,
  type SearchMaterialsV2QueryVariables,
} from '@/graphql/api/generated'

import { toSearchFacetsVariables } from './searchArgs'
import {
  parseFacetsJson,
  parseIgnoredScope,
  parseSearchCenter,
  type SearchCenter,
  type SearchFacetsData,
} from './searchFacets'
import { useRefetchOnChange } from './searchRequest'

export type SearchFacetsResult = {
  /** Counters; the previous ones while the next are loading, null when degraded. */
  facets: SearchFacetsData | null
  /** Results of the search; null while unknown or degraded. */
  total: number | null
  /** "Where" values and geographic arguments the API did not apply (`contextJson.scope.ignored`). */
  ignored: string[]
  /**
   * Where distances are measured from (`contextJson.center`); the previous one while the next
   * loads, null when the API knows none.
   */
  center: SearchCenter | null
  loading: boolean
  degraded: boolean
}

/**
 * Counters of the current search (`materialSearchFacets`), in the same scope and the same
 * context as the results.
 *
 * `no-cache`, like the results: the context header is not part of Apollo's cache key, so the
 * counters are fetched again when the global context changes (`contextIri`).
 */
export const useSearchFacets = (
  variables: SearchMaterialsV2QueryVariables,
  contextIri: string | null
): SearchFacetsResult => {
  const facetsVariables = useMemo(
    () => toSearchFacetsVariables(variables),
    [variables]
  )

  const { data, previousData, loading, refetch } = useQuery(
    SearchMaterialFacetsV2Document,
    {
      variables: facetsVariables,
      fetchPolicy: 'no-cache',
      errorPolicy: 'all',
      notifyOnNetworkStatusChange: true,
    }
  )
  useRefetchOnChange(contextIri, refetch)

  const current = data?.materialSearchFacets
  const shown = current ?? previousData?.materialSearchFacets

  return useMemo(
    () => ({
      facets: parseFacetsJson(shown?.facetsJson),
      total: shown?.total ?? null,
      ignored: parseIgnoredScope(current?.contextJson),
      center: parseSearchCenter(shown?.contextJson),
      loading,
      degraded: !!shown?.degraded,
    }),
    [shown, current, loading]
  )
}
