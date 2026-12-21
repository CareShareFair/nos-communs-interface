import type { ReactNode } from 'react'

export type CatalogPickerSelectionMode = 'single' | 'multiple'

/** Normalized row for catalogue + selection panel (templates or “my materials”). */
export type CatalogPickerItem = {
  id: string
  name: string
  slug?: string
  description?: string | null
  brand?: string | null
  model?: string | null
  category?: { id: string; name: string; slug?: string } | null
  /** Thumbnail URL (parent may substitute a placeholder). */
  imageUrl: string
  /** Present for API-backed rows (accessory linked material). */
  instanceManagementEnabled?: boolean
}

export type CatalogPickerSearchFieldProps = {
  label: ReactNode
  helperText?: string
  placeholder: string
  value: string
  onChange: (value: string) => void
}

export type CatalogPickerPrimaryAction = {
  label: string
  onClick: () => void
  disabled?: boolean
  loading?: boolean
}

export type CatalogPickerSecondaryAction = {
  label: string
  onClick: () => void
}

export type MaterialCatalogSplitPickerProps = {
  /** E.g. “how it works” callout — omitted for accessory picker. */
  helpBanner?: ReactNode
  search: CatalogPickerSearchFieldProps
  catalogItems: CatalogPickerItem[]
  loading: boolean
  /** Initial load with nothing in cache yet. */
  isInitialLoading?: boolean
  /** Empty state: no search vs all templates selected (multiple mode). */
  debouncedSearchTerm: string
  selectionMode: CatalogPickerSelectionMode
  selectedItems: CatalogPickerItem[]
  onCatalogItemClick: (item: CatalogPickerItem) => void
  onRemoveSelected: (item: CatalogPickerItem) => void
  onClearSelection?: () => void
  /** i18n strings supplied by the caller. */
  strings: {
    availableCount: (count: number) => string
    selectedTitle: string
    selectedEmpty: string
    emptySearchTitle: string
    emptySearchDescription: string
    allSelectedTitle: string
    allSelectedDescription: string
    clearSelection: string
    /** Preview-only column: label for clearing selected material. */
    removeSelection?: string
  }
  primaryAction?: CatalogPickerPrimaryAction | null
  secondaryAction?: CatalogPickerSecondaryAction | null
  /** Sticky bottom action bar on mobile (default true). Disable inside dialogs. */
  useMobileBottomActionBar?: boolean
  /** Below single selection (e.g. MaterialCard preview). */
  singleSelectionFooter?: ReactNode
  /**
   * In `previewOnly`, extra content under preview / empty state (e.g. form actions), still in right column.
   */
  previewOnlyTrailing?: ReactNode
  /** Content rendered just above action buttons (desktop + mobile). */
  actionsTopContent?: ReactNode
  /**
   * Accessory dialog: right column is card preview only (no bullet list / count badge).
   * “Remove” clears selection.
   */
  rightColumnVariant?: 'default' | 'previewOnly'
  /** Desktop catalogue grid column count (default 3). */
  desktopCatalogColumns?: number
  /**
   * `full`: name, category, brand/model, description.
   * `compact`: name and brand/model only (includes selected list in default variant).
   */
  catalogCardLayout?: 'full' | 'compact'
}
