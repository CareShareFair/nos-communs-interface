import {
  getCoreRowModel,
  RowSelectionState,
  useReactTable,
} from '@tanstack/react-table'
import React, { memo, ReactNode, useCallback, useMemo } from 'react'

import { Table } from '@/components/molecules/Table/Table'
import { MaterialTable_MaterialFragment } from '@/graphql/api/generated'

import {
  MaterialTableRow,
  useMaterialTableColumns,
} from './useMaterialTableColumns'

type BulkActions = ReturnType<
  typeof import('@/hooks/useBulkActions').useBulkActions
>

const MaterialTableComponent = ({
  materials,
  emptyState,
  bulkActions,
  refetch,
}: {
  materials: MaterialTable_MaterialFragment[]
  emptyState: ReactNode
  bulkActions?: BulkActions
  refetch?: () => void
}) => {
  // Memoized row selection to prevent unnecessary re-renders
  const rowSelection = useMemo(
    () =>
      bulkActions
        ? bulkActions?.selectedItemIds.reduce((acc, id) => {
            const index = materials.findIndex((row) => row.id === id)
            if (index !== -1) {
              acc[index] = true
            }
            return acc
          }, {} as RowSelectionState)
        : {},
    [bulkActions?.selectedItemIds, materials]
  )

  const columns = useMaterialTableColumns(refetch)

  // Memoized row selection change handler
  const handleRowSelectionChange = useCallback(
    (updater: any) => {
      if (!bulkActions || typeof updater !== 'function') return

      const newSelection = updater(rowSelection)
      const selectedIds = Object.keys(newSelection)
        .filter((key) => newSelection[key])
        .map((key) => materials[Number.parseInt(key, 10)].id)

      for (const id of selectedIds) {
        if (!bulkActions.selectedItemIds.includes(id)) {
          bulkActions.toggleItemSelection(id)
        }
      }

      for (const id of bulkActions.selectedItemIds) {
        if (!selectedIds.includes(id)) {
          bulkActions.toggleItemSelection(id)
        }
      }
    },
    [bulkActions, rowSelection, materials]
  )

  const table = useReactTable<MaterialTableRow>({
    data: materials,
    columns,
    getCoreRowModel: getCoreRowModel(),
    onRowSelectionChange: handleRowSelectionChange,
    state: { rowSelection },
    enableRowSelection: !!bulkActions,
  })

  if (materials.length === 0) return <>{emptyState}</>

  return <Table table={table} />
}

export const MaterialTable = memo(MaterialTableComponent)
