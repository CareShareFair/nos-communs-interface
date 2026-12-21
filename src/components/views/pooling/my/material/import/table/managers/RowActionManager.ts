import type { MaterialImportRow } from '../../types'
import type { IRowActionManager } from '../types'

export class RowActionManager implements IRowActionManager {
  /**
   * Check if a row can be imported
   */

  canImportRow(row: MaterialImportRow): boolean {
    return row.importStatus === 'pending'
  }

  /**
   * Get the button state for a row action
   */

  getRowActionButtonState(row: MaterialImportRow): {
    variant: 'primary' | 'loading' | 'error'
    disabled: boolean
    label: string
  } {
    switch (row.importStatus) {
      case 'pending': {
        return {
          variant: 'primary',
          disabled: false,
          label: 'pooling.my_materials.import.buttons.import',
        }
      }
      case 'processing': {
        return {
          variant: 'loading',
          disabled: true,
          label: 'pooling.my_materials.import.status.processing',
        }
      }
      case 'error': {
        return {
          variant: 'error',
          disabled: true,
          label: 'pooling.my_materials.import.status.error',
        }
      }
      case 'success': {
        return {
          variant: 'primary',
          disabled: true,
          label: 'pooling.my_materials.import.status.success',
        }
      }
      default: {
        return {
          variant: 'primary',
          disabled: true,
          label: 'pooling.my_materials.import.status.unknown',
        }
      }
    }
  }

  /**
   * Check if bulk actions can be performed on selected rows
   */

  canPerformBulkActions(
    selectedRows: string[],
    allRows: MaterialImportRow[],
    isImporting: boolean,
    isPaused: boolean
  ): boolean {
    if (selectedRows.length === 0) return false
    if (isImporting && !isPaused) return false
    return true
  }

  /**
   * Get importable rows from selection
   */
  getImportableRows(
    selectedRows: string[],
    allRows: MaterialImportRow[]
  ): MaterialImportRow[] {
    return allRows.filter(
      (row) => selectedRows.includes(row.id) && this.canImportRow(row)
    )
  }

  /**
   * Get bulk action availability
   */
  getBulkActionAvailability(
    selectedRows: string[],
    allRows: MaterialImportRow[],
    isImporting: boolean,
    isPaused: boolean
  ): {
    canDelete: boolean
    canImport: boolean
    importableCount: number
  } {
    const canPerformBulk = this.canPerformBulkActions(
      selectedRows,
      allRows,
      isImporting,
      isPaused
    )

    const importableRows = this.getImportableRows(selectedRows, allRows)

    return {
      canDelete: canPerformBulk,
      canImport: canPerformBulk && importableRows.length > 0,
      importableCount: importableRows.length,
    }
  }

  /**
   * Validate row data before import
   */

  validateRowForImport(row: MaterialImportRow): {
    isValid: boolean
    errors: string[]
  } {
    const errors: string[] = []

    // Check required fields
    if (!row.name || row.name.trim() === '') {
      errors.push('Name is required')
    }

    // Check data integrity
    if (row.price !== null && row.price !== undefined && row.price < 0) {
      errors.push('Price cannot be negative')
    }

    if (row.images && !Array.isArray(row.images)) {
      errors.push('Images must be an array')
    }

    return {
      isValid: errors.length === 0,
      errors,
    }
  }

  /**
   * Get import priority for a row (lower = higher priority)
   */

  getImportPriority(row: MaterialImportRow): number {
    let priority = 0

    // Prioritize rows with errors to retry first
    if (row.importStatus === 'error') {
      priority -= 10
    }

    // Prioritize rows with complete data
    if (row.name) {
      priority -= 5
    }

    if (row.price !== null && row.price !== undefined) {
      priority -= 3
    }

    if (row.images && row.images.length > 0) {
      priority -= 2
    }

    // Use original row index as tie-breaker (maintain original order)
    priority += row.originalRowIndex * 0.001

    return priority
  }

  /**
   * Sort rows by import priority
   */
  sortRowsByImportPriority(rows: MaterialImportRow[]): MaterialImportRow[] {
    return [...rows].sort((a, b) => {
      return this.getImportPriority(a) - this.getImportPriority(b)
    })
  }

  /**
   * Get estimated import time for rows
   */

  getEstimatedImportTime(rows: MaterialImportRow[]): {
    totalRows: number
    estimatedMinutes: number
    estimatedSeconds: number
  } {
    const totalRows = rows.length

    // Rough estimate: 2 seconds per row on average
    const estimatedSeconds = totalRows * 2
    const estimatedMinutes = Math.floor(estimatedSeconds / 60)

    return {
      totalRows,
      estimatedMinutes,
      estimatedSeconds: estimatedSeconds % 60,
    }
  }
}
