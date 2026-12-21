import { createContext, useCallback, useContext, useMemo } from 'react'

import type { ValueLabelOf } from './clauseLabel'
import { fieldOf, type ListEntityConfig } from './core/entityConfig'
import type { ListSpec } from './core/listSpec'

/**
 * Values of a field that are records of another entity (`ListValueSource`): the communities of
 * a user are too many for the config to list. Their filter searches them through the field's
 * facet (`adminListFacets` with `search`, which reaches beyond the 50 most frequent with their
 * counts); a clause holds slugs, which the entity page names (chips, a value checked earlier):
 * the generic filter form and chips only ask.
 */

export interface ListValueLabelsRequest {
  readonly source: string
  readonly values: readonly string[]
}

export interface ListValueTransport {
  /** The labels of the values asked, keyed by source then value; a value not found is absent. */
  readonly useLabels: (
    requests: readonly ListValueLabelsRequest[]
  ) => Readonly<Record<string, Readonly<Record<string, string>>>>
}

const noValues: ListValueTransport = {
  useLabels: () => ({}),
}

export const ListValueContext = createContext<ListValueTransport>(noValues)

export function useListValueLabels(
  requests: readonly ListValueLabelsRequest[]
) {
  return useContext(ListValueContext).useLabels(requests)
}

/**
 * How the looked-up values of a spec's clauses read (« Communauté est Résidence Victor Hugo »):
 * one lookup for every clause on such a field; the slug stands in while the name is unknown.
 */
export function useClauseValueLabels<Row>(
  config: ListEntityConfig<Row>,
  spec: ListSpec
): ValueLabelOf {
  const key = spec.filters
    .map((filter) => `${filter.field}:${filter.values.join(',')}`)
    .join('|')
  const requests = useMemo(() => {
    const bySource = new Map<string, Set<string>>()
    for (const filter of spec.filters) {
      const source = fieldOf(config, filter.field)?.values?.source
      if (!source || filter.values.length === 0) continue
      const values = bySource.get(source) ?? new Set<string>()
      filter.values.forEach((value) => values.add(value))
      bySource.set(source, values)
    }
    return [...bySource].map(([source, values]) => ({
      source,
      values: [...values].sort(),
    }))
    // The clauses' fields and values are the identity of the request.
  }, [config, key])
  const labels = useListValueLabels(requests)
  return useCallback(
    (field: string, value: string) => {
      const source = fieldOf(config, field)?.values?.source
      return source ? labels[source]?.[value] : undefined
    },
    [config, labels]
  )
}
