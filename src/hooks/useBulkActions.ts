import { useCallback, useMemo, useState } from 'react'

import { useMutationQueue } from './useMutationQueue'

export interface UseBulkActionsProps<T> {
  items: Array<T & { id: string }>
  createDeleteMutation: (id: string) => () => Promise<unknown>
  onSuccess?: (deletedCount: number) => void
  onError?: () => void
  /** When set, only these ids are processed (e.g. bookings that support unarchive). */
  filterBatchItemIds?: (selectedIds: string[], items: T[]) => string[]
  /** Called when the batch would be empty after filtering (e.g. no eligible rows). */
  onNoEligibleItemsInBatch?: () => void
}

export const useBulkActions = <T>({
  items,
  createDeleteMutation,
  onSuccess,
  onError,
  filterBatchItemIds,
  onNoEligibleItemsInBatch,
}: UseBulkActionsProps<T>) => {
  const { progress, isActive, addMutations, processQueue, reset } =
    useMutationQueue()

  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([])
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)

  const selectedItems = useMemo(
    () => items.filter((item) => selectedItemIds.includes(item.id)),
    [items, selectedItemIds]
  )

  const isSelectionMode = useMemo(
    () => selectedItemIds.length > 0,
    [selectedItemIds.length]
  )

  const toggleItemSelection = useCallback((itemId: string) => {
    setSelectedItemIds((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId]
    )
  }, [])

  const selectAllItems = useCallback(() => {
    setSelectedItemIds(items.map((item) => item.id))
  }, [items])

  const clearSelection = useCallback(() => {
    setSelectedItemIds([])
  }, [])

  const handleBatchDelete = useCallback(async () => {
    if (selectedItemIds.length === 0) return

    const batchIds = filterBatchItemIds
      ? filterBatchItemIds(selectedItemIds, items)
      : selectedItemIds

    if (batchIds.length === 0) {
      onNoEligibleItemsInBatch?.()
      setIsDeleteDialogOpen(false)
      return
    }

    try {
      reset()
      const mutations = batchIds.map(createDeleteMutation)
      addMutations(mutations)

      await processQueue()

      const deletedCount = batchIds.length
      clearSelection()
      setIsDeleteDialogOpen(false)

      if (onSuccess) {
        onSuccess(deletedCount)
      }
    } catch {
      if (onError) {
        onError()
      }
    }
  }, [
    selectedItemIds,
    items,
    filterBatchItemIds,
    onNoEligibleItemsInBatch,
    reset,
    createDeleteMutation,
    addMutations,
    processQueue,
    clearSelection,
    onSuccess,
    onError,
  ])

  const openDeleteDialog = useCallback(() => {
    setIsDeleteDialogOpen(true)
  }, [])

  const closeDeleteDialog = useCallback(() => {
    setIsDeleteDialogOpen(false)
  }, [])

  return {
    selectedItemIds,
    selectedItems,
    isSelectionMode,
    toggleItemSelection,
    selectAllItems,
    clearSelection,
    handleBatchDelete,
    openDeleteDialog,
    closeDeleteDialog,
    isDeleteDialogOpen,
    progress,
    isActive,
  }
}
