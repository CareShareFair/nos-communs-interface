import { createContext, useContext } from 'react'

import type { ListSpec } from './core/listSpec'

/**
 * Counts of a list for other specs than the one shown — the tiles, the values in a filter
 * popover. The entity page provides how to count (its transport, `useAdminListCounts.ts` for
 * the admin lists); the generic components only ask.
 */

export interface ListCounts {
  /** One per spec asked, in the same order; `undefined` while unknown. */
  readonly counts: readonly (number | undefined)[]
  readonly loading: boolean
  /** The counts could not be obtained (refused spec, network). */
  readonly failed: boolean
}

/** One value of a field and the rows the list would have with only that value on the field. */
export interface ListFacetBucket {
  /** The string a clause carries (`"true"`, `"Lille"`); `null` for the rows without one. */
  readonly value: string | null
  readonly count: number
  /** The value as it reads, on a multi-valued field (a community's name); read `label ?? value`. */
  readonly label?: string | null
}

export interface ListFacets {
  /** Per field asked: its values, most frequent first. `undefined` while unknown. */
  readonly facets:
    Readonly<Record<string, readonly ListFacetBucket[]>> | undefined
  readonly loading: boolean
}

export interface ListCountTransport {
  /** The total of each spec. */
  readonly useCounts: (specs: readonly ListSpec[]) => ListCounts
  /**
   * The values of `fields` under `spec`, each counted. A field's facet ignores the clauses on
   * that field: choosing a value replaces them, and the list then has exactly that count.
   * `search` keeps, on text and multi-valued fields, only the values (or labels) containing it,
   * case and accents ignored, before the server's cap; the `null` bucket is then left out.
   * `spec` null: nothing is asked.
   */
  readonly useFacets: (
    spec: ListSpec | null,
    fields: readonly string[],
    search?: string
  ) => ListFacets
}

const noCounts: ListCountTransport = {
  useCounts: (specs) => ({
    counts: specs.map(() => undefined),
    loading: false,
    failed: false,
  }),
  useFacets: () => ({ facets: undefined, loading: false }),
}

export const ListCountContext = createContext<ListCountTransport>(noCounts)

/** The totals of `specs`, by the transport of the list around. */
export function useListCounts(specs: readonly ListSpec[]): ListCounts {
  return useContext(ListCountContext).useCounts(specs)
}

/** The counted values of `field` under `spec` (`null`: none asked), narrowed by `search`. */
export function useListFacet(
  spec: ListSpec | null,
  field: string,
  search = ''
): { buckets: readonly ListFacetBucket[] | undefined; loading: boolean } {
  const { facets, loading } = useContext(ListCountContext).useFacets(
    spec,
    [field],
    search
  )
  return { buckets: facets?.[field], loading }
}
