import type { MaterialImportRow } from '../../types'
import type { ISelectionManager } from '../types'

export class SelectionManager implements ISelectionManager {
  /**
   * Get the index of a row by its ID
   */

  getRowIndex(rowId: string, rows: MaterialImportRow[]): number {
    return rows.findIndex((row) => row.id === rowId)
  }

  /**
   * Get all row IDs between two indices (inclusive)
   */

  getIntervalSelection(
    startIndex: number,
    endIndex: number,
    rows: MaterialImportRow[]
  ): string[] {
    const start = Math.min(startIndex, endIndex)
    const end = Math.max(startIndex, endIndex)
    return rows.slice(start, end + 1).map((row) => row.id)
  }

  /**
   * Calculate new selection based on action
   */

  calculateNewSelection(
    currentSelection: string[],
    rowId: string,
    isMultiSelect: boolean,
    action: 'select' | 'deselect' | 'toggle'
  ): string[] {
    const isCurrentlySelected = currentSelection.includes(rowId)

    switch (action) {
      case 'select': {
        return isCurrentlySelected
          ? currentSelection
          : [...currentSelection, rowId]
      }

      case 'deselect': {
        return currentSelection.filter((id) => id !== rowId)
      }

      case 'toggle': {
        return isCurrentlySelected
          ? currentSelection.filter((id) => id !== rowId)
          : [...currentSelection, rowId]
      }

      default: {
        return currentSelection
      }
    }
  }

  /**
   * Calculate interval selection for multi-select operations
   */
  calculateIntervalSelection(
    currentSelection: string[],
    startIndex: number,
    endIndex: number,
    rows: MaterialImportRow[],
    shouldDeselect: boolean
  ): string[] {
    const intervalIds = this.getIntervalSelection(startIndex, endIndex, rows)

    if (shouldDeselect) {
      // Remove all interval IDs from current selection
      return currentSelection.filter((id) => !intervalIds.includes(id))
    }

    // Add all interval IDs to current selection
    const newSelection = [...currentSelection]
    for (const id of intervalIds) {
      if (!newSelection.includes(id)) {
        newSelection.push(id)
      }
    }
    return newSelection
  }

  /**
   * Get preview selection for visual feedback during hover
   */
  getPreviewSelection(
    lastSelectedIndex: number,
    currentIndex: number,
    rows: MaterialImportRow[]
  ): string[] {
    return this.getIntervalSelection(lastSelectedIndex, currentIndex, rows)
  }

  /**
   * Check if all visible rows are selected
   */

  isAllSelected(
    selectedRows: string[],
    visibleRows: MaterialImportRow[]
  ): boolean {
    if (visibleRows.length === 0) return false
    return selectedRows.length === visibleRows.length
  }

  /**
   * Get all visible row IDs
   */

  getAllVisibleRowIds(visibleRows: MaterialImportRow[]): string[] {
    return visibleRows.map((row) => row.id)
  }

  /**
   * Validate selection against current rows
   */

  validateSelection(
    selection: string[],
    availableRows: MaterialImportRow[]
  ): string[] {
    const availableIds = new Set(availableRows.map((row) => row.id))
    return selection.filter((id) => availableIds.has(id))
  }

  /**
   * Get selection statistics
   */

  getSelectionStats(
    selectedRows: string[],
    allRows: MaterialImportRow[]
  ): {
    totalSelected: number
    pendingSelected: number
    processingSelected: number
    errorSelected: number
  } {
    const selectedRowsData = allRows.filter((row) =>
      selectedRows.includes(row.id)
    )

    return {
      totalSelected: selectedRows.length,
      pendingSelected: selectedRowsData.filter(
        (row) => row.importStatus === 'pending'
      ).length,
      processingSelected: selectedRowsData.filter(
        (row) => row.importStatus === 'processing'
      ).length,
      errorSelected: selectedRowsData.filter(
        (row) => row.importStatus === 'error'
      ).length,
    }
  }
}
