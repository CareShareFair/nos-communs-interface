import { useQuery } from '@apollo/client/react'
import { useCallback, useEffect, useMemo, useRef } from 'react'

import {
  SearchAlertFragment,
  SearchMaterialsV2Document,
  type SearchMaterialsV2Query,
  type SearchMaterialsV2QueryVariables,
} from '@/graphql/api/generated'

import type { SearchResultMaterial } from './results/SearchResultRow'
import type { SearchState } from './searchParams'
import { useRefetchOnChange } from './searchRequest'
import { describeSearch, isActualSearch, useSearchTracking } from './tracking'

/**
 * - `stale`: the API counts results but the page is empty (ids gone since the count, or a
 *   shared URL pointing past the last page).
 */
export type SearchResultsStatus =
  'loading' | 'error' | 'empty' | 'stale' | 'results'

export type SearchResults = {
  status: SearchResultsStatus
  materials: SearchResultMaterial[]
  totalCount: number
  alert?: SearchAlertFragment
  /** URL keys the API received: only these may be relaxed by the empty state. */
  applied: ReadonlySet<keyof SearchState>
  retry: () => void
}

/** A result as the query returns it (card fields and the owner's community kind). */
type SearchNode = NonNullable<
  NonNullable<
    NonNullable<
      NonNullable<SearchMaterialsV2Query['searchMaterials']>['edges']
    >[number]
  >['node']
>

const now = () =>
  typeof performance !== 'undefined' ? performance.now() : Date.now()

export type SearchRequest = {
  variables: SearchMaterialsV2QueryVariables
  /** URL keys the API receives (`appliedSearchKeys`). */
  applied: ReadonlySet<keyof SearchState>
  /** The global context the search is made in (`context/useSearchContext`). */
  contextIri: string | null
}

/**
 * Runs the search of the URL state and reports it.
 *
 * `no-cache`: the context header (`X-Communo-Context-Iri`, added by the Apollo middleware from
 * the global context) is not part of Apollo's cache key, so a cached page could show the prices
 * and scope of another context. For the same reason a change of context re-runs the query
 * (`useRefetchOnChange`) — the URL, and the search, stay as they are.
 */
export const useSearchResults = (
  state: SearchState,
  { variables, applied, contextIri }: SearchRequest
): SearchResults => {
  const track = useSearchTracking()
  const variablesKey = JSON.stringify(variables)

  const { data, error, loading, refetch } = useQuery(
    SearchMaterialsV2Document,
    {
      variables,
      fetchPolicy: 'no-cache',
      errorPolicy: 'all',
      notifyOnNetworkStatusChange: true,
    }
  )

  // Telemetry reads the latest state without re-running its effects on every render.
  const stateRef = useRef(state)
  stateRef.current = state
  const startedAtRef = useRef(now())

  const criteriaKey = JSON.stringify({
    ...variables,
    after: undefined,
    contextIri,
  })
  useEffect(() => {
    const summary = describeSearch(stateRef.current)
    if (isActualSearch(summary)) {
      track('search_performed', summary)
    }
  }, [criteriaKey, track])

  useEffect(() => {
    startedAtRef.current = now()
  }, [variablesKey, contextIri])

  useRefetchOnChange(contextIri, refetch)

  const searchMaterials = data?.searchMaterials
  const materials = useMemo(
    () =>
      (searchMaterials?.edges ?? [])
        .map((edge) => edge?.node)
        .filter((node): node is SearchNode => !!node),
    [searchMaterials]
  )
  const totalCount = searchMaterials?.totalCount ?? 0
  const alert = data?.materialSearchAlerts?.edges?.[0]?.node ?? undefined
  const failed = !!error && !searchMaterials

  useEffect(() => {
    if (loading || !searchMaterials) {
      return
    }
    track('search_results_loaded', {
      ...describeSearch(stateRef.current),
      results_count: materials.length,
      total_count: totalCount,
      duration_ms: Math.round(now() - startedAtRef.current),
      has_alert: !!alert,
    })
    // One event per response: `no-cache` hands a new `searchMaterials` object each time.
  }, [searchMaterials, loading])

  useEffect(() => {
    if (loading || !failed || !error) {
      return
    }
    track('search_error', {
      ...describeSearch(stateRef.current),
      error_message: error.message,
    })
  }, [error, failed, loading, track])

  const retry = useCallback(() => {
    startedAtRef.current = now()
    refetch().catch(() => undefined)
  }, [refetch])

  let status: SearchResultsStatus = 'results'
  if (loading) {
    status = 'loading'
  } else if (failed) {
    status = 'error'
  } else if (materials.length === 0) {
    status = totalCount > 0 ? 'stale' : 'empty'
  }

  return { status, materials, totalCount, alert, applied, retry }
}
