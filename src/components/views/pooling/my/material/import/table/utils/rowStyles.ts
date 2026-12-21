import { TABLE_CSS_VARS } from '../config'
import type { RowStyles, RowStyleState } from '../types'

/**
 * Calculate row styles based on its state
 */
export function calculateRowStyles(state: RowStyleState): RowStyles {
  const { isSelected, isPreviewDeselect, isPreviewSelect, isFocused } = state

  const styles: RowStyles = {
    cursor: 'pointer',
  }

  // Background color priority (highest to lowest):
  // 1. Selected (not being deselected)
  // 2. Preview select
  // 3. Preview deselect
  // 4. Focused
  // 5. Default (handled by CSS hover)

  if (isSelected && !isPreviewDeselect) {
    styles.backgroundColor = TABLE_CSS_VARS.selectedRowBg
    styles.color = TABLE_CSS_VARS.selectedRowColor
  } else if (isPreviewSelect) {
    styles.backgroundColor = TABLE_CSS_VARS.previewSelectBg
    styles.color = TABLE_CSS_VARS.previewSelectColor
    styles.border = TABLE_CSS_VARS.previewSelectBorder
    styles.userSelect = 'none'
    styles.WebkitUserSelect = 'none'
    styles.MozUserSelect = 'none'
    styles.msUserSelect = 'none'
  } else if (isPreviewDeselect) {
    styles.backgroundColor = TABLE_CSS_VARS.previewDeselectBg
    styles.color = TABLE_CSS_VARS.previewDeselectColor
    styles.border = TABLE_CSS_VARS.previewDeselectBorder
    styles.userSelect = 'none'
    styles.WebkitUserSelect = 'none'
    styles.MozUserSelect = 'none'
    styles.msUserSelect = 'none'
  } else if (isFocused) {
    styles.backgroundColor = TABLE_CSS_VARS.focusedRowBg
    styles.border = TABLE_CSS_VARS.focusedRowBorder
    styles.outline = 'none'
  }

  return styles
}

/**
 * Get CSS class names for dark mode theming
 */
export function getDarkModeClasses(state: RowStyleState): string {
  const { isSelected, isPreviewDeselect, isPreviewSelect, isFocused } = state

  const classes: string[] = []

  if (isSelected && !isPreviewDeselect) {
    classes.push('dark:bg-blue-800', 'dark:text-blue-100')
  } else if (isPreviewSelect) {
    classes.push(
      'dark:bg-blue-900',
      'dark:text-blue-200',
      'dark:border-blue-600'
    )
  } else if (isPreviewDeselect) {
    classes.push('dark:bg-red-900', 'dark:text-red-200', 'dark:border-red-600')
  } else if (isFocused) {
    classes.push('dark:bg-gray-700', 'dark:border-blue-400')
  } else {
    classes.push('hover:bg-gray-50', 'dark:hover:bg-gray-800')
  }

  return classes.join(' ')
}

/**
 * Check if row is in a preview state
 */
export function isRowInPreviewState(state: RowStyleState): boolean {
  return (
    state.isPreviewSelected &&
    (state.isPreviewSelect || state.isPreviewDeselect)
  )
}

/**
 * Get row accessibility state
 */
export function getRowAccessibilityState(
  state: RowStyleState,
  rowIndex: number,
  totalRows: number
): Record<string, string | number | boolean> {
  return {
    'aria-rowindex': rowIndex + 1,
    'aria-selected': state.isSelected,
    'aria-setsize': totalRows,
    'aria-posinset': rowIndex + 1,
    tabIndex: state.isFocused ? 0 : -1,
    role: 'row',
  }
}

/**
 * Create row style state from props
 */
export function createRowStyleState(
  isSelected: boolean,
  previewSelection: string[],
  rowId: string,
  lastActionWasDeselect: boolean,
  focusedRowIndex: number | null,
  currentRowIndex: number
): RowStyleState {
  const isPreviewSelected = previewSelection.includes(rowId)
  const isPreviewDeselect =
    isPreviewSelected && isSelected && lastActionWasDeselect
  const isPreviewSelect =
    isPreviewSelected && !isSelected && !lastActionWasDeselect
  const isFocused = focusedRowIndex === currentRowIndex

  return {
    isSelected,
    isPreviewSelected,
    isPreviewDeselect,
    isPreviewSelect,
    isFocused,
  }
}

/**
 * Get row animation props for framer-motion
 */
export function getRowAnimationProps() {
  return {
    layout: true,
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
    transition: { duration: 0.2 },
  }
}
