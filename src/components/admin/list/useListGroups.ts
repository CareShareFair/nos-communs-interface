import { useContext, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { fieldOf, type ListEntityConfig } from './core/entityConfig'
import { groupKeyOf, groupStarts, groupTotal } from './core/grouping'
import type { ListSpec } from './core/listSpec'
import { ListCountContext } from './useListCount'

/** The header row shown above the first row of a group on the page. */
export interface ListGroupHeader {
  /** The value, as it reads: « désactivé », « Lille », « Non renseigné ». */
  readonly label: string
  /** Rows of the whole list in the group; `undefined` while unknown or beyond the facet. */
  readonly total: number | undefined
  readonly countOnPage: number
  /** What follows the label, when the list words it itself (« 12 membres »). */
  readonly countText?: string
}

/**
 * The group headers of a page, keyed by the index of the row they come before; `null` when the
 * list is not grouped. Totals come from one `adminListFacets` call on the grouped field under
 * the same spec: a group cut between two pages keeps its full total on both.
 */
export function useListGroups<Row>(
  config: ListEntityConfig<Row>,
  spec: ListSpec,
  rows: readonly Row[]
): Map<number, ListGroupHeader> | null {
  const { t } = useTranslation()
  const field = spec.groupBy ? fieldOf(config, spec.groupBy) : undefined
  const { facets } = useContext(ListCountContext).useFacets(
    field ? spec : null,
    field ? [field.id] : []
  )
  const buckets = field ? facets?.[field.id] : undefined

  return useMemo(() => {
    if (!field) return null
    const labelOf = (key: string | null): string => {
      if (key === null) return t('admin:list.group.empty')
      const choice = field.choices?.find(({ value }) => value === key)
      return choice ? t(choice.labelKey) : key
    }
    return new Map(
      groupStarts(rows, (row) => groupKeyOf(field, row)).map((start) => [
        start.index,
        {
          label: labelOf(start.key),
          total: groupTotal(buckets, start.key),
          countOnPage: start.countOnPage,
        },
      ])
    )
  }, [field, rows, buckets, t])
}
