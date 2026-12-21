import type { SortState, TableConfig } from './types'

export const DEFAULT_SORT_STATE: SortState = {
  field: 'name',
  direction: 'asc',
}

export const DEFAULT_TABLE_CONFIG: TableConfig = {
  columns: [
    {
      key: 'select',
      label: '',
      width: '40px',
      textAlign: 'center',
      sortable: false,
      sticky: true,
    },
    {
      key: 'number',
      label: 'pooling.my_materials.import.table.headers.number',
      width: '60px',
      textAlign: 'center',
      sortable: false,
    },
    {
      key: 'name',
      label: 'pooling.my_materials.import.table.headers.name',
      width: 'auto',
      textAlign: 'left',
      sortable: true,
    },
    {
      key: 'price',
      label: 'pooling.my_materials.import.table.headers.price',
      width: '80px',
      textAlign: 'right',
      sortable: true,
    },
    {
      key: 'images',
      label: 'pooling.my_materials.import.table.headers.images',
      width: '80px',
      textAlign: 'center',
      sortable: false,
    },
    {
      key: 'actions',
      label: '',
      width: '120px',
      textAlign: 'center',
      sortable: false,
    },
  ],
  defaultSort: DEFAULT_SORT_STATE,
  maxHeight: '40vh',
  enableKeyboardNavigation: true,
  enableBulkActions: true,
  enableRowSelection: true,
}

// CSS Variables for theming
export const TABLE_CSS_VARS = {
  selectedRowBg: 'var(--chakra-colors-blue-100)',
  selectedRowColor: 'var(--chakra-colors-blue-900)',
  previewSelectBg: 'var(--chakra-colors-blue-50)',
  previewSelectColor: 'var(--chakra-colors-blue-900)',
  previewDeselectBg: 'var(--chakra-colors-red-50)',
  previewDeselectColor: 'var(--chakra-colors-red-700)',
  focusedRowBg: 'var(--chakra-colors-blue-100)',
  focusedRowBorder: '2px solid var(--chakra-colors-blue-400)',
  previewSelectBorder: '1px dashed var(--chakra-colors-blue-300)',
  previewDeselectBorder: '1px dashed var(--chakra-colors-red-400)',
} as const

// Keyboard shortcuts
export const KEYBOARD_SHORTCUTS = {
  ARROW_UP: 'ArrowUp',
  ARROW_DOWN: 'ArrowDown',
  SPACE: ' ',
  ESCAPE: 'Escape',
  SELECT_ALL: 'a',
  SHIFT: 'Shift',
} as const

// Interactive element selectors (to ignore clicks)
export const INTERACTIVE_SELECTORS = 'button, input, select, checkbox'

// Animation settings
export const ANIMATION_CONFIG = {
  duration: 0.2,
  rowEntry: {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
  },
  bulkActionBar: {
    initial: { opacity: 0, y: -10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
  },
} as const
