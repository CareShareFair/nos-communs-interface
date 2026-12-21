import type { MaterialImportRow } from '../../types'
import type { ISortingManager, SortDirection, SortField } from '../types'

export class SortingManager implements ISortingManager {
  /**
   * Sort rows by field and direction
   */
  sortRows(
    rows: MaterialImportRow[],
    field: SortField,
    direction: SortDirection
  ): MaterialImportRow[] {
    return [...rows].sort((a, b) => {
      const aVal = a[field]
      const bVal = b[field]

      // Handle null/undefined values
      if (aVal === null || aVal === undefined) return 1
      if (bVal === null || bVal === undefined) return -1

      // Special handling for different field types
      let comparison: number

      switch (field) {
        case 'price': {
          comparison = this.compareNumbers(aVal as number, bVal as number)
          break
        }
        case 'originalRowIndex': {
          comparison = this.compareNumbers(aVal as number, bVal as number)
          break
        }
        case 'images': {
          comparison = this.compareArrays(aVal as string[], bVal as string[])
          break
        }
        case 'selected': {
          comparison = this.compareBooleans(aVal as boolean, bVal as boolean)
          break
        }
        default: {
          comparison = this.compareStrings(String(aVal), String(bVal))
        }
      }

      return direction === 'asc' ? comparison : -comparison
    })
  }

  /**
   * Get next sort direction when clicking on a column
   */

  getNextSortDirection(
    currentField: SortField,
    newField: SortField,
    currentDirection: SortDirection
  ): SortDirection {
    if (currentField === newField) {
      // Same field: toggle direction
      return currentDirection === 'asc' ? 'desc' : 'asc'
    }

    // Different field: start with ascending
    return 'asc'
  }

  /**
   * Check if a field is sortable
   */

  isSortableField(field: string): field is SortField {
    const sortableFields: SortField[] = [
      'name',
      'description',
      'brand',
      'model',
      'price',
      'status',
      'importStatus',
      'originalRowIndex',
    ]
    return sortableFields.includes(field as SortField)
  }

  /**
   * Get sort indicator for UI
   */

  getSortIndicator(
    currentField: SortField,
    targetField: SortField,
    direction: SortDirection
  ): string {
    if (currentField !== targetField) return ''
    return direction === 'asc' ? ' ↑' : ' ↓'
  }

  /**
   * Compare two strings using locale comparison
   */

  private compareStrings(a: string, b: string): number {
    return a.localeCompare(b)
  }

  /**
   * Compare two numbers
   */

  private compareNumbers(a: number, b: number): number {
    return a - b
  }

  /**
   * Compare two arrays by their length
   */

  private compareArrays(a: unknown[], b: unknown[]): number {
    return a.length - b.length
  }

  /**
   * Compare two booleans
   */

  private compareBooleans(a: boolean, b: boolean): number {
    if (a === b) return 0
    return a ? 1 : -1
  }

  /**
   * Get default sort state for a field
   */

  getDefaultSortDirection(field: SortField): SortDirection {
    // Some fields default to descending
    const descendingDefaults: SortField[] = ['price', 'originalRowIndex']
    return descendingDefaults.includes(field) ? 'desc' : 'asc'
  }

  /**
   * Create a stable sort key for consistent sorting
   */

  createSortKey(row: MaterialImportRow, field: SortField): string {
    const value = row[field]
    const fallback = row.id // Use ID as stable fallback

    if (value === null || value === undefined) {
      return `zzz_${fallback}` // Sort nulls to end
    }

    switch (field) {
      case 'price': {
        return `${String(value).padStart(10, '0')}_${fallback}`
      }
      case 'originalRowIndex': {
        return `${String(value).padStart(10, '0')}_${fallback}`
      }
      default: {
        return `${String(value)}_${fallback}`
      }
    }
  }
}
