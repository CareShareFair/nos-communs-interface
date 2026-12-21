import type { SortingState } from '@tanstack/react-table'

import { fieldOf, type ListEntityConfig } from './core/entityConfig'
import { LIST_SPEC_BOUNDS, type ListSort } from './core/listSpec'

/**
 * The bridge between the spec's sort keys (fields) and TanStack's sorting state (columns). A
 * field names the column that shows it; a column sorts by the sortable field it shows.
 */

/** The sortable field a column sorts by, if any. */
export function sortFieldOfColumn<Row>(
  config: ListEntityConfig<Row>,
  columnId: string
): string | undefined {
  return config.fields.find(
    (field) => field.sortable && (field.column ?? field.id) === columnId
  )?.id
}

export function toSortingState<Row>(
  config: ListEntityConfig<Row>,
  sort: readonly ListSort[]
): SortingState {
  return sort.flatMap(({ field, dir }) => {
    const column = fieldOf(config, field)?.column ?? field
    return [{ id: column, desc: dir === 'desc' }]
  })
}

/** The sort keys of a new TanStack state: the sortable fields of its columns, three at most. */
export function fromSortingState<Row>(
  config: ListEntityConfig<Row>,
  sorting: SortingState
): ListSort[] {
  const next: ListSort[] = sorting.flatMap(({ id, desc }) => {
    const field = sortFieldOfColumn(config, id)
    return field ? [{ field, dir: desc ? 'desc' : 'asc' } as ListSort] : []
  })
  return next.slice(0, LIST_SPEC_BOUNDS.maxSorts)
}
