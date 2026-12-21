import { useCallback, useEffect, useMemo, useState } from 'react'

import type { MaterialImportRow } from '../../types'
import { DEFAULT_SORT_STATE } from '../config'
import { SortingManager } from '../managers/SortingManager'
import type {
  SortDirection,
  SortField,
  SortState,
  UseTableSortingReturn,
} from '../types'

interface UseTableSortingProps {
  rows: MaterialImportRow[]
  onSortedRowsChange?: (sortedRows: MaterialImportRow[]) => void
  defaultSort?: SortState
}

export function useTableSorting({
  rows,
  onSortedRowsChange,
  defaultSort = DEFAULT_SORT_STATE,
}: UseTableSortingProps): UseTableSortingReturn {
  const [sortField, setSortField] = useState<SortField>(defaultSort.field)
  const [sortDirection, setSortDirection] = useState<SortDirection>(
    defaultSort.direction
  )

  const sortingManager = useMemo(() => new SortingManager(), [])

  // Filter out successfully imported rows
  const visibleRows = useMemo(() => {
    return rows.filter((row) => row.importStatus !== 'success')
  }, [rows])

  const sortState: SortState = {
    field: sortField,
    direction: sortDirection,
  }

  const sortedRows = useMemo(() => {
    const sorted = sortingManager.sortRows(
      visibleRows,
      sortField,
      sortDirection
    )
    return sorted
  }, [visibleRows, sortField, sortDirection, sortingManager])

  // Notify parent of sorted rows changes
  useEffect(() => {
    if (onSortedRowsChange) {
      onSortedRowsChange(sortedRows)
    }
  }, [sortedRows, onSortedRowsChange])

  const handleSort = useCallback(
    (field: SortField) => {
      const newDirection = sortingManager.getNextSortDirection(
        sortField,
        field,
        sortDirection
      )

      setSortField(field)
      setSortDirection(newDirection)
    },
    [sortField, sortDirection, sortingManager]
  )

  const resetSort = useCallback(() => {
    setSortField(defaultSort.field)
    setSortDirection(defaultSort.direction)
  }, [defaultSort])

  const setSortState = useCallback((newSortState: SortState) => {
    setSortField(newSortState.field)
    setSortDirection(newSortState.direction)
  }, [])

  const getSortIndicator = useCallback(
    (field: SortField): string => {
      return sortingManager.getSortIndicator(sortField, field, sortDirection)
    },
    [sortField, sortDirection, sortingManager]
  )

  const isSortableField = useCallback(
    (field: string): field is SortField => {
      return sortingManager.isSortableField(field)
    },
    [sortingManager]
  )

  return {
    sortState,
    sortedRows,
    handlers: {
      handleSort,
      resetSort,
      setSortState,
    },
    computed: {
      getSortIndicator,
      isSortableField,
    },
  }
}
