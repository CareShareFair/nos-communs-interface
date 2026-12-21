import type { MaterialImportRow } from '../types'

export type SortDirection = 'asc' | 'desc'
export type SortField = keyof MaterialImportRow

export interface SortState {
  field: SortField
  direction: SortDirection
}

export interface SelectionState {
  selectedRows: string[]
  lastSelectedIndex: number | null
  lastActionWasDeselect: boolean
  previewSelection: string[]
  focusedRowIndex: number | null
  isShiftPressed: boolean
}

export interface KeyboardNavigationState {
  focusedRowIndex: number | null
  isShiftPressed: boolean
}

export interface KeyboardEventHandlers {
  onArrowDown: () => void
  onArrowUp: () => void
  onSpace: (event: KeyboardEvent) => void
  onEscape: () => void
  onSelectAll: (event: KeyboardEvent) => void
  onShiftPress: () => void
  onShiftRelease: () => void
}

export interface RowStyleState {
  isSelected: boolean
  isPreviewSelected: boolean
  isPreviewDeselect: boolean
  isPreviewSelect: boolean
  isFocused: boolean
}

export interface RowStyles {
  backgroundColor?: string
  color?: string
  cursor?: string
  border?: string
  outline?: string
  userSelect?: string
  WebkitUserSelect?: string
  MozUserSelect?: string
  msUserSelect?: string
}

export interface RowActionHandlers {
  onSingleImport: (rowId: string) => Promise<void>
  onRowSelection: (rowId: string, isSelected: boolean) => void
  onRowClick: (rowId: string, event: React.MouseEvent) => void
  onRowHover: (rowId: string, isEntering: boolean) => void
}

export interface BulkActionHandlers {
  onBulkDelete: () => void
  onSelectAll: () => void
  onDeselectAll: () => void
}

export interface TableColumn {
  key: string
  label: string
  width?: string
  textAlign?: 'left' | 'center' | 'right'
  sortable?: boolean
  sticky?: boolean
}

export interface TableConfig {
  columns: TableColumn[]
  defaultSort: SortState
  maxHeight?: string
  enableKeyboardNavigation?: boolean
  enableBulkActions?: boolean
  enableRowSelection?: boolean
}

export interface ImportTableProps {
  rows: MaterialImportRow[]
  onImportSuccess: () => void
  selectedRows: string[]
  onSelectionChange: (selectedRows: string[]) => void
  onSortedRowsChange: (sortedRows: MaterialImportRow[]) => void
  config?: Partial<TableConfig>
}

export interface UseTableSelectionReturn {
  selectionState: SelectionState
  handlers: {
    handleRowSelection: (rowId: string, isSelected: boolean) => void
    handleRowClick: (rowId: string, event: React.MouseEvent) => void
    handleRowHover: (rowId: string, isEntering: boolean) => void
    onSelectAll: () => void
    onDeselectAll: () => void
  }
  computed: {
    isAllSelected: boolean
    getRowIndex: (rowId: string) => number
    getIntervalSelection: (startIndex: number, endIndex: number) => string[]
  }
  internal?: {
    setShiftPressed: (pressed: boolean) => void
    setFocusedIndex: (index: number | null) => void
    updatePreviewSelection: (selection: string[]) => void
    updateLastSelectedIndex: (index: number | null) => void
    updateLastActionWasDeselect: (wasDeselect: boolean) => void
    visibleRows: MaterialImportRow[]
  }
}

export interface UseTableSortingReturn {
  sortState: SortState
  sortedRows: MaterialImportRow[]
  handlers: {
    handleSort: (field: SortField) => void
    resetSort: () => void
    setSortState: (newSortState: SortState) => void
  }
  computed: {
    getSortIndicator: (field: SortField) => string
    isSortableField: (field: string) => field is SortField
  }
}

export interface UseKeyboardNavigationReturn {
  keyboardState: KeyboardNavigationState
  handlers: KeyboardEventHandlers
}

export interface UseRowActionsReturn {
  handlers: {
    onSingleImport: (rowId: string) => Promise<void>
    onBulkDelete: () => void
  }
}

export interface ISelectionManager {
  getRowIndex(rowId: string, rows: MaterialImportRow[]): number
  getIntervalSelection(
    startIndex: number,
    endIndex: number,
    rows: MaterialImportRow[]
  ): string[]
  calculateNewSelection(
    currentSelection: string[],
    rowId: string,
    isMultiSelect: boolean,
    action: 'select' | 'deselect' | 'toggle'
  ): string[]
  getPreviewSelection(
    lastSelectedIndex: number,
    currentIndex: number,
    rows: MaterialImportRow[]
  ): string[]
}

export interface ISortingManager {
  sortRows(
    rows: MaterialImportRow[],
    field: SortField,
    direction: SortDirection
  ): MaterialImportRow[]
  getNextSortDirection(
    currentField: SortField,
    newField: SortField,
    currentDirection: SortDirection
  ): SortDirection
}

export interface IKeyboardManager {
  shouldHandleKeyEvent(event: KeyboardEvent): boolean
  getNextFocusIndex(
    currentIndex: number | null,
    direction: 'up' | 'down',
    maxIndex: number
  ): number
  isSelectionKey(key: string): boolean
  isNavigationKey(key: string): boolean
}

export interface IRowActionManager {
  canImportRow(row: MaterialImportRow): boolean
  getRowActionButtonState(row: MaterialImportRow): {
    variant: 'primary' | 'loading' | 'error'
    disabled: boolean
    label: string
  }
}
