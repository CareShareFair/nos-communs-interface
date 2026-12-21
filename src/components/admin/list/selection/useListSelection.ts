import type { RowSelectionState, Updater } from '@tanstack/react-table'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import type { ListEntity, ListSpec } from '../core/listSpec'
import {
  applyPageRowSelection,
  EMPTY_SELECTION,
  offPageCount,
  pageRowSelection,
  type SelectedRow,
  selectionScopeKey,
} from './selection'
import { useAdminSelectionStore } from './selectionStore'

/**
 * The selection of a list, wired to its table: TanStack sees the page's rows only (its header
 * checkbox selects this page), the store keeps the rows of every page. The selection is
 * dropped when the list's rows change (`selectionScopeKey`) and when the list is left.
 */
export function useListSelection(
  entity: ListEntity,
  spec: ListSpec,
  pageRows: readonly SelectedRow[]
) {
  const selection = useAdminSelectionStore(
    (store) => store.byEntity[entity] ?? EMPTY_SELECTION
  )
  const replace = useAdminSelectionStore((store) => store.replace)
  const clearStore = useAdminSelectionStore((store) => store.clear)
  const deselectStore = useAdminSelectionStore((store) => store.deselect)
  const [capReached, setCapReached] = useState(false)

  const clear = useCallback(() => {
    clearStore(entity)
    setCapReached(false)
  }, [clearStore, entity])

  const scope = selectionScopeKey(spec)
  const scopeRef = useRef(scope)
  useEffect(() => {
    if (scopeRef.current === scope) return
    scopeRef.current = scope
    clear()
  }, [scope, clear])

  // Leaving the list drops its selection: coming back later starts afresh.
  useEffect(() => () => clearStore(entity), [clearStore, entity])

  const pageIds = useMemo(() => pageRows.map(({ id }) => id), [pageRows])
  const rowSelection = useMemo(
    () => pageRowSelection(selection, pageIds),
    [selection, pageIds]
  )

  const onRowSelectionChange = useCallback(
    (updater: Updater<RowSelectionState>) => {
      const next =
        typeof updater === 'function' ? updater(rowSelection) : updater
      const result = applyPageRowSelection(selection, pageRows, next)
      replace(entity, result.selection)
      setCapReached(result.refused > 0)
    },
    [rowSelection, selection, pageRows, replace, entity]
  )

  const deselect = useCallback(
    (ids: readonly string[]) => deselectStore(entity, ids),
    [deselectStore, entity]
  )

  return {
    selection,
    selectedRows: useMemo(() => [...selection.values()], [selection]),
    count: selection.size,
    offPage: offPageCount(selection, pageIds),
    capReached,
    rowSelection,
    onRowSelectionChange,
    deselect,
    clear,
  }
}

export type ListSelectionApi = ReturnType<typeof useListSelection>
