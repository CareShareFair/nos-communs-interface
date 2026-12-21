import { useCallback, useEffect, useMemo, useState } from 'react'
import { useDebounce } from 'react-use'

import { PageInfo } from '@/types'

type SelectionSource = 'single' | 'bulk'

export type BulkEntitySelectionControlResult = {
  allowed: boolean
  reason?: string
}

type BulkEntitySelectionControlContext<T> = {
  selectedItems: T[]
  source: SelectionSource
}

type BulkEntitySelectionControl<T> = (
  item: T,
  context: BulkEntitySelectionControlContext<T>
) => BulkEntitySelectionControlResult

type BulkEntitySelectorOptions<T> = {
  getItemId: (item: T) => string
  initialSelectedItems?: T[]
  defaultPageSize?: number
  debounceMs?: number
  canSelectItem?: BulkEntitySelectionControl<T>
  onErrorChange?: (error: string | null) => void
}

export const useBulkEntitySelector = <T>({
  getItemId,
  initialSelectedItems = [],
  defaultPageSize = 20,
  debounceMs = 300,
  canSelectItem,
  onErrorChange,
}: BulkEntitySelectorOptions<T>) => {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [afterCursor, setAfterCursor] = useState<string | undefined>()
  const [beforeCursor, setBeforeCursor] = useState<string | undefined>()
  const [pageSize, setPageSize] = useState(defaultPageSize)
  const [error, setError] = useState<string | null>(null)
  const [selectedById, setSelectedById] = useState<Record<string, T>>(() => {
    return initialSelectedItems.reduce<Record<string, T>>(
      (accumulator, item) => {
        accumulator[getItemId(item)] = item
        return accumulator
      },
      {}
    )
  })

  useDebounce(
    () => {
      setDebouncedSearch(search.trim())
    },
    debounceMs,
    [search]
  )

  useEffect(() => {
    setAfterCursor(undefined)
    setBeforeCursor(undefined)
  }, [debouncedSearch])

  useEffect(() => {
    onErrorChange?.(error)
  }, [error, onErrorChange])

  const selectedItems = useMemo(
    () => Object.values(selectedById),
    [selectedById]
  )

  const clearError = useCallback(() => setError(null), [])

  const setSelectedItems = useCallback(
    (items: T[]) => {
      setSelectedById(
        items.reduce<Record<string, T>>((accumulator, item) => {
          accumulator[getItemId(item)] = item
          return accumulator
        }, {})
      )
    },
    [getItemId]
  )

  const canAddItem = useCallback(
    (item: T, source: SelectionSource) => {
      if (!canSelectItem)
        return { allowed: true } as BulkEntitySelectionControlResult
      return canSelectItem(item, {
        selectedItems,
        source,
      })
    },
    [canSelectItem, selectedItems]
  )

  const isSelected = useCallback(
    (itemOrId: T | string) => {
      const id = typeof itemOrId === 'string' ? itemOrId : getItemId(itemOrId)
      return Boolean(selectedById[id])
    },
    [getItemId, selectedById]
  )

  const toggleItem = useCallback(
    (item: T) => {
      const id = getItemId(item)

      if (selectedById[id]) {
        setSelectedById((previous) => {
          const next = { ...previous }
          delete next[id]
          return next
        })
        clearError()
        return
      }

      const control = canAddItem(item, 'single')
      if (!control.allowed) {
        setError(control.reason || null)
        return
      }

      setSelectedById((previous) => ({
        ...previous,
        [id]: item,
      }))
      clearError()
    },
    [canAddItem, clearError, getItemId, selectedById]
  )

  const addAllVisible = useCallback(
    (items: T[]) => {
      let blockedReason: string | null = null

      setSelectedById((previous) => {
        const next = { ...previous }
        for (const item of items) {
          const id = getItemId(item)
          if (next[id]) continue

          const control = canSelectItem
            ? canSelectItem(item, {
                selectedItems: Object.values(next),
                source: 'bulk',
              })
            : { allowed: true }

          if (control.allowed) {
            next[id] = item
            continue
          }

          if (!blockedReason) {
            blockedReason = control.reason || null
          }
        }

        return next
      })

      setError(blockedReason)
    },
    [canSelectItem, getItemId]
  )

  const removeItem = useCallback(
    (itemOrId: T | string) => {
      const id = typeof itemOrId === 'string' ? itemOrId : getItemId(itemOrId)
      setSelectedById((previous) => {
        if (!previous[id]) return previous
        const next = { ...previous }
        delete next[id]
        return next
      })
    },
    [getItemId]
  )

  const clearSelected = useCallback(() => {
    setSelectedById({})
    clearError()
  }, [clearError])

  const goToNextPage = useCallback((pageInfo: PageInfo) => {
    if (!pageInfo.hasNextPage) return
    setAfterCursor(pageInfo.endCursor || undefined)
    setBeforeCursor(undefined)
  }, [])

  const goToPreviousPage = useCallback((pageInfo: PageInfo) => {
    if (!pageInfo.hasPreviousPage) return
    setBeforeCursor(pageInfo.startCursor || undefined)
    setAfterCursor(undefined)
  }, [])

  const resetPagination = useCallback(() => {
    setAfterCursor(undefined)
    setBeforeCursor(undefined)
  }, [])

  return {
    search,
    setSearch,
    debouncedSearch,
    pageSize,
    setPageSize,
    afterCursor,
    beforeCursor,
    error,
    setError,
    clearError,
    selectedItems,
    setSelectedItems,
    isSelected,
    canAddItem,
    toggleItem,
    addAllVisible,
    removeItem,
    clearSelected,
    goToNextPage,
    goToPreviousPage,
    resetPagination,
  }
}
