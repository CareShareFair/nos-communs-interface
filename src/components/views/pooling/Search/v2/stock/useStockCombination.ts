import { useQuery } from '@apollo/client/react'
import { useCallback, useMemo, useState } from 'react'

import {
  type SearchMaterialsV2QueryVariables,
  SearchStockCombinationDocument,
} from '@/graphql/api/generated'

import type { SearchState } from '../searchParams'
import { useRefetchOnChange } from '../searchRequest'
import type { SearchResultsStatus } from '../useSearchResults'
import {
  parseStockCombination,
  type StockCombination,
  stockCombinationVariables,
  type StockNeedKind,
  stockNeedKind,
} from './stockCombination'

export type StockCombinationState = {
  /** More than one unit is looked for and the search has results: the banner has its place. */
  wanted: boolean
  loading: boolean
  combination: StockCombination | null
  kind: StockNeedKind | null
}

type Options = {
  variables: SearchMaterialsV2QueryVariables
  /** Status of the search's results (`useSearchResults`): a combination needs results. */
  resultsStatus: SearchResultsStatus
  /** The global context the search is made in: a change re-runs the combination. */
  contextIri: string | null
}

/**
 * Whether the combination of `key` has its place: the search has results for these criteria.
 * A page or sort change reloads the results without changing the combination (it has neither
 * page nor sort): while they reload, or when a page past the last comes back empty, the
 * combination of criteria that had results stays, rather than being dropped and asked again.
 */
export const isCombinationWanted = (
  key: string | null,
  status: SearchResultsStatus,
  lastKeyWithResults: string | null
): boolean =>
  key !== null &&
  (status === 'results' ||
    ((status === 'loading' || status === 'stale') &&
      key === lastKeyWithResults))

/**
 * How to gather the quantity of the URL (`materialStockCombination`, US-26): asked once the
 * search has results and more than one unit is looked for, with the same criteria and the
 * dates. `no-cache`, like every query of the search: the answer depends on the context header,
 * which Apollo's cache key does not see. A failed or unreadable answer shows no banner.
 *
 * Called by the page, above the switch between grid and map, so that changing view keeps it.
 */
export const useStockCombination = (
  state: Pick<SearchState, 'from' | 'to' | 'qty'>,
  { variables: searchVariables, resultsStatus, contextIri }: Options
): StockCombinationState => {
  const computed = stockCombinationVariables(searchVariables, state)
  const computedKey = computed === null ? null : JSON.stringify(computed)
  const [lastKeyWithResults, setLastKeyWithResults] = useState<string | null>(
    null
  )
  if (resultsStatus === 'results' && computedKey !== lastKeyWithResults) {
    // Adjusted while rendering (no effect): the next render already sees it.
    setLastKeyWithResults(computedKey)
  }
  const wantedNow = isCombinationWanted(
    computedKey,
    resultsStatus,
    lastKeyWithResults
  )
  const variablesKey = wantedNow ? computedKey : null
  const variables = useMemo(
    () => (variablesKey === null ? null : computed),
    [variablesKey]
  )

  const { data, loading, refetch } = useQuery(SearchStockCombinationDocument, {
    variables: variables ?? undefined,
    skip: variables === null,
    fetchPolicy: 'no-cache',
    errorPolicy: 'all',
  })
  const refetchAsked = useCallback(
    () => (variables === null ? Promise.resolve() : refetch()),
    [variables, refetch]
  )
  useRefetchOnChange(contextIri, refetchAsked)

  const json = data?.materialStockCombination?.combinationJson
  const combination = useMemo(() => parseStockCombination(json), [json])
  const wanted = variables !== null

  return {
    wanted,
    loading: wanted && loading,
    combination: wanted && !loading ? combination : null,
    kind: wanted && !loading ? stockNeedKind(combination) : null,
  }
}
