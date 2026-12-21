import { useCallback, useMemo, useState } from 'react'

import type { MaterialImportRow } from '../../types'
import { SelectionManager } from '../managers/SelectionManager'
import type { SelectionState, UseTableSelectionReturn } from '../types'

interface UseTableSelectionProps {
  rows: MaterialImportRow[]
  selectedRows: string[]
  onSelectionChange: (selectedRows: string[]) => void
}

export function useTableSelection({
  rows,
  selectedRows,
  onSelectionChange,
}: UseTableSelectionProps): UseTableSelectionReturn {
  const [lastSelectedIndex, setLastSelectedIndex] = useState<number | null>(
    null
  )
  const [lastActionWasDeselect, setLastActionWasDeselect] = useState(false)
  const [previewSelection, setPreviewSelection] = useState<string[]>([])
  const [focusedRowIndex, setFocusedRowIndex] = useState<number | null>(null)
  const [isShiftPressed, setIsShiftPressed] = useState(false)

  const selectionManager = useMemo(() => new SelectionManager(), [])

  // Filter out successfully imported rows
  const visibleRows = useMemo(() => {
    return rows.filter((row) => row.importStatus !== 'success')
  }, [rows])

  const selectionState: SelectionState = {
    selectedRows,
    lastSelectedIndex,
    lastActionWasDeselect,
    previewSelection,
    focusedRowIndex,
    isShiftPressed,
  }

  const getRowIndex = useCallback(
    (rowId: string): number => {
      return selectionManager.getRowIndex(rowId, visibleRows)
    },
    [selectionManager, visibleRows]
  )

  const getIntervalSelection = useCallback(
    (startIndex: number, endIndex: number): string[] => {
      return selectionManager.getIntervalSelection(
        startIndex,
        endIndex,
        visibleRows
      )
    },
    [selectionManager, visibleRows]
  )

  const handleRowSelection = useCallback(
    (rowId: string, isSelected: boolean) => {
      const newSelection = selectionManager.calculateNewSelection(
        selectedRows,
        rowId,
        false,
        isSelected ? 'select' : 'deselect'
      )
      onSelectionChange(newSelection)
    },
    [selectedRows, onSelectionChange, selectionManager]
  )

  const handleRowClick = useCallback(
    (rowId: string, event: React.MouseEvent) => {
      // Don't toggle if clicking on interactive elements
      if (
        (event.target as HTMLElement).closest('button, input, select, checkbox')
      ) {
        return
      }

      // Prevent text selection when using Shift+click
      if (event.shiftKey) {
        event.preventDefault()
      }

      const currentIndex = getRowIndex(rowId)

      if (event.shiftKey && lastSelectedIndex !== null) {
        // Shift+click: select/deselect interval based on last action
        const newSelection = selectionManager.calculateIntervalSelection(
          selectedRows,
          lastSelectedIndex,
          currentIndex,
          visibleRows,
          lastActionWasDeselect
        )

        onSelectionChange(newSelection)
        setPreviewSelection([]) // Clear preview after selection
      } else {
        // Normal click: toggle single row
        const isSelected = selectedRows.includes(rowId)
        const willDeselect = isSelected

        handleRowSelection(rowId, !isSelected)
        setLastActionWasDeselect(willDeselect)
      }

      // Always update lastSelectedIndex to the current clicked row
      setLastSelectedIndex(currentIndex)
    },
    [
      selectedRows,
      handleRowSelection,
      lastSelectedIndex,
      lastActionWasDeselect,
      getRowIndex,
      selectionManager,
      visibleRows,
      onSelectionChange,
    ]
  )

  const handleRowHover = useCallback(
    (rowId: string, isEntering: boolean) => {
      if (isEntering && isShiftPressed && lastSelectedIndex !== null) {
        const currentIndex = getRowIndex(rowId)
        const intervalIds = getIntervalSelection(
          lastSelectedIndex,
          currentIndex
        )
        setPreviewSelection(intervalIds)
      } else if (!isEntering) {
        setPreviewSelection([])
      }
    },
    [isShiftPressed, lastSelectedIndex, getRowIndex, getIntervalSelection]
  )

  const onSelectAll = useCallback(() => {
    const allVisibleIds = selectionManager.getAllVisibleRowIds(visibleRows)
    onSelectionChange(allVisibleIds)
    setLastSelectedIndex(null)
    setLastActionWasDeselect(false)
  }, [visibleRows, onSelectionChange, selectionManager])

  const onDeselectAll = useCallback(() => {
    onSelectionChange([])
    setLastSelectedIndex(null)
    setLastActionWasDeselect(true)
  }, [onSelectionChange])

  const isAllSelected = useMemo(() => {
    return selectionManager.isAllSelected(selectedRows, visibleRows)
  }, [selectedRows, visibleRows, selectionManager])

  // Expose internal state setters for keyboard navigation
  const setShiftPressed = useCallback((pressed: boolean) => {
    setIsShiftPressed(pressed)
    if (!pressed) {
      setPreviewSelection([])
    }
  }, [])

  const setFocusedIndex = useCallback((index: number | null) => {
    setFocusedRowIndex(index)
  }, [])

  const updatePreviewSelection = useCallback((selection: string[]) => {
    setPreviewSelection(selection)
  }, [])

  const updateLastSelectedIndex = useCallback((index: number | null) => {
    setLastSelectedIndex(index)
  }, [])

  const updateLastActionWasDeselect = useCallback((wasDeselect: boolean) => {
    setLastActionWasDeselect(wasDeselect)
  }, [])

  return {
    selectionState,
    handlers: {
      handleRowSelection,
      handleRowClick,
      handleRowHover,
      onSelectAll,
      onDeselectAll,
    },
    computed: {
      isAllSelected,
      getRowIndex,
      getIntervalSelection,
    },
    // Internal state setters for advanced usage (keyboard navigation)
    internal: {
      setShiftPressed,
      setFocusedIndex,
      updatePreviewSelection,
      updateLastSelectedIndex,
      updateLastActionWasDeselect,
      visibleRows,
    },
  }
}
