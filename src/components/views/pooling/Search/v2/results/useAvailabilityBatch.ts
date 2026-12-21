import { useQuery } from '@apollo/client/react'
import { createContext, useContext, useMemo } from 'react'

import { SearchAvailabilityBatchDocument } from '@/graphql/api/generated'

import type { SearchState } from '../searchParams'
import {
  availabilityBatchVariables,
  type AvailabilityCriteria,
  type AvailabilityIndex,
  isAskablePeriod,
  NO_AVAILABILITY,
  orderByCoverage,
  parseAvailabilityItems,
} from './availabilityBatch'
import { useSettledAvailability } from './useSettledAvailability'

const NO_MATERIALS: ReadonlyArray<{ id: string }> = []

/**
 * Availability of the results of the page at the searched dates, in one request for the whole
 * page (`materialAvailabilityBatch`, ≤ 50 ids). Nothing is asked, and the results keep their
 * units, while no start date is set or the period is one the API refuses (`isAskablePeriod`).
 *
 * `no-cache`, like every query of the search: the answer depends on the viewer and the network
 * scope, which Apollo's cache key does not see. The answer never filters the results: it
 * annotates them (`resultCoverage`) and reorders the page under "relevance"
 * (`orderByCoverage`). A failed request reads as "availability unknown" on every result.
 */
export const useAvailabilityBatch = (
  materials: ReadonlyArray<{ id: string }>,
  { from, to, qty }: AvailabilityCriteria
): AvailabilityIndex => {
  const computed = availabilityBatchVariables(
    materials.map((material) => material.id),
    { from, to, qty }
  )
  const variablesKey = JSON.stringify(computed)
  const variables = useMemo(() => computed, [variablesKey])

  const { data, loading } = useQuery(SearchAvailabilityBatchDocument, {
    variables: variables ?? undefined,
    skip: variables === null,
    fetchPolicy: 'no-cache',
    errorPolicy: 'all',
  })
  const itemsJson = data?.materialAvailabilityBatch?.itemsJson
  const byId = useMemo(() => parseAvailabilityItems(itemsJson), [itemsJson])

  const askable = isAskablePeriod({ from, to })

  return useMemo(
    () =>
      askable
        ? {
            active: true,
            pending: variables !== null && loading,
            quantity: qty ?? 1,
            byId: variables === null ? NO_AVAILABILITY.byId : byId,
          }
        : NO_AVAILABILITY,
    [askable, qty, variables, loading, byId]
  )
}

/** Availability of the page, for the rows it lists (none outside a search with dates). */
export const AvailabilityContext =
  createContext<AvailabilityIndex>(NO_AVAILABILITY)

export const useAvailabilityIndex = (): AvailabilityIndex =>
  useContext(AvailabilityContext)

type PageResults = { status: string; materials: ReadonlyArray<{ id: string }> }

/**
 * The availability of the page of `results` and the page as shown: under "relevance", the
 * results that cover the need first (`orderByCoverage`), by the last answer while the next one
 * loads (`useSettledAvailability`); the API's order for any other sort.
 */
export const useResultsAvailability = <R extends PageResults>(
  results: R,
  state: AvailabilityCriteria & Pick<SearchState, 'sort'>
): { availability: AvailabilityIndex; results: R } => {
  const availability = useAvailabilityBatch(
    results.status === 'results' ? results.materials : NO_MATERIALS,
    state
  )
  const ordering = useSettledAvailability(
    availability,
    results.status === 'results' ? results.materials.map(({ id }) => id) : []
  )
  const relevance = state.sort === 'relevance'
  const shown = useMemo(() => {
    const materials = relevance
      ? orderByCoverage(results.materials, ordering)
      : results.materials

    return materials === results.materials
      ? results
      : ({ ...results, materials: materials as R['materials'] } as R)
  }, [results, ordering, relevance])

  return { availability, results: shown }
}
