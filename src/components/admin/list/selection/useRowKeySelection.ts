import type {
  OnChangeFn,
  RowSelectionState,
  Updater,
} from '@tanstack/react-table'
import { useCallback, useMemo } from 'react'

import {
  fromRowKeySelection,
  type KeyedRow,
  toRowKeySelection,
} from './rowKeySelection'

/**
 * The table's selection of a list whose record may be a row of several groups: TanStack keys
 * rows by `rowKey`, the list's selection holds records (by id). Checking one row checks the
 * record's other rows too.
 */
export function useRowKeySelection(
  rows: readonly KeyedRow[],
  rowSelection: RowSelectionState,
  onRowSelectionChange: OnChangeFn<RowSelectionState>
) {
  const tableSelection = useMemo(
    () => toRowKeySelection(rows, rowSelection),
    [rows, rowSelection]
  )
  const onTableSelectionChange = useCallback(
    (updater: Updater<RowSelectionState>) => {
      const next =
        typeof updater === 'function' ? updater(tableSelection) : updater
      onRowSelectionChange(
        fromRowKeySelection(rows, rowSelection, tableSelection, next)
      )
    },
    [rows, rowSelection, tableSelection, onRowSelectionChange]
  )
  return { rowSelection: tableSelection, onRowSelectionChange: onTableSelectionChange }
}
