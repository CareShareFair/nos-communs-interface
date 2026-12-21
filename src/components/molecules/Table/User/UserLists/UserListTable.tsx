import {
  getCoreRowModel,
  RowSelectionState,
  useReactTable,
} from '@tanstack/react-table'
import React, { ReactNode } from 'react'

import { Table } from '@/components/molecules/Table/Table'

import { UserListRow, useUserListTableColumns } from './useUserListTableColumns'

interface BulkActions {
  selectedItemIds: string[]
  isSelectionMode: boolean
  toggleItemSelection: (id: string) => void
  selectedItems: Array<{ id: string }>
  isActive: boolean
}

export const UserListTable = ({
  lists,
  emptyState,
  bulkActions,
}: {
  lists: UserListRow[]
  emptyState: ReactNode
  bulkActions?: BulkActions
}) => {
  const columns = useUserListTableColumns()
  const data = React.useMemo(() => lists, [lists])

  const rowSelection: RowSelectionState = React.useMemo(() => {
    if (!bulkActions) return {}

    return bulkActions.selectedItemIds.reduce(
      (acc: Record<string, boolean>, id: string) => {
        const index = data.findIndex((row) => row.id === id)
        if (index !== -1) {
          acc[index] = true
        }
        return acc
      },
      {}
    )
  }, [bulkActions, data])

  const table = useReactTable<UserListRow>({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    onRowSelectionChange: (updater) => {
      if (!bulkActions || typeof updater !== 'function') return

      const newSelection = updater(rowSelection)
      const selectedIds = Object.keys(newSelection)
        .filter((key) => newSelection[key])
        .map((key) => data[Number.parseInt(key, 10)].id)
        .filter((id): id is string => !!id)

      selectedIds.forEach((id: string) => {
        if (!bulkActions.selectedItemIds.includes(id)) {
          bulkActions.toggleItemSelection(id)
        }
      })

      bulkActions.selectedItemIds.forEach((id: string) => {
        if (!selectedIds.includes(id)) {
          bulkActions.toggleItemSelection(id)
        }
      })
    },
    state: { rowSelection },
    enableRowSelection: !!bulkActions,
  })

  if (data.length === 0) return <>{emptyState}</>

  return <Table table={table} />
}
