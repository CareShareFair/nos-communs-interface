import { useMemo } from 'react'

import type { SearchMaterialsV2QueryVariables } from '@/graphql/api/generated'

import type { SearchContextState } from './context/useSearchContext'
import { appliedSearchKeys, toSearchMaterialsVariables } from './searchArgs'
import type { SearchState } from './searchParams'

export type SearchVariables = {
  variables: SearchMaterialsV2QueryVariables
  /** URL keys the API receives: only these may be relaxed by the empty state. */
  applied: ReadonlySet<keyof SearchState>
}

/**
 * Variables of the results and facets queries, stable across renders while the criteria do
 * not change (a new object would re-run the queries).
 */
export const useSearchVariables = (
  state: SearchState,
  { memberCircles, lockedNetwork, actsForACommunity }: SearchContextState
): SearchVariables => {
  const lockedNetworkSlug = lockedNetwork?.slug ?? null
  const computed = toSearchMaterialsVariables(state, memberCircles, {
    lockedNetworkSlug,
    actsForACommunity,
  })
  const variablesKey = JSON.stringify(computed)

  const variables = useMemo(() => computed, [variablesKey])
  const applied = useMemo(
    () => appliedSearchKeys(variables, { lockedNetworkSlug }),
    [variables, lockedNetworkSlug]
  )

  return { variables, applied }
}
