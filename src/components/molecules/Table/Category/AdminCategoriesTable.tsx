import { Box, Card } from '@chakra-ui/react'
import {
  getCoreRowModel,
  OnChangeFn,
  RowSelectionState,
  useReactTable,
} from '@tanstack/react-table'
import React from 'react'

import { Table } from '@/components/molecules/Table/Table'
import type { AdminCategories_CategoryFragment } from '@/graphql/api/generated'

import {
  type AdminCategoriesTableEditProps,
  type AdminCategoriesTableRow,
  categoryFragmentToRow,
  useAdminCategoriesTableColumns,
} from './useAdminCategoriesTableColumns'

interface AdminCategoriesTableProps {
  categories: AdminCategories_CategoryFragment[]
  onRowClick?: (category: AdminCategoriesTableRow) => void
  selectedId?: string | null
  hideHeader?: boolean
  editProps?: AdminCategoriesTableEditProps | null
  enableRowSelection?: boolean
  selectedIds?: string[]
  onSelectionChange?: (selectedIds: string[]) => void
}

export const AdminCategoriesTable = ({
  categories,
  onRowClick,
  selectedId,
  hideHeader = false,
  editProps = null,
  enableRowSelection = false,
  selectedIds = [],
  onSelectionChange,
}: AdminCategoriesTableProps) => {
  const columns = useAdminCategoriesTableColumns(editProps)

  const data: AdminCategoriesTableRow[] = React.useMemo(
    () => categories.map(categoryFragmentToRow),
    [categories]
  )

  const rowSelection: RowSelectionState = React.useMemo(() => {
    const set: RowSelectionState = {}
    data.forEach((row) => {
      if (selectedIds.includes(row.id)) set[row.id] = true
    })
    return set
  }, [data, selectedIds])

  const handleRowSelectionChange: OnChangeFn<RowSelectionState> =
    React.useCallback(
      (updater) => {
        if (!onSelectionChange) return
        const next =
          typeof updater === 'function' ? updater(rowSelection) : updater
        const ids = data.filter((row) => next[row.id]).map((row) => row.id)
        onSelectionChange(ids)
      },
      [data, rowSelection, onSelectionChange]
    )

  const table = useReactTable<AdminCategoriesTableRow>({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    state: {
      ...(enableRowSelection ? { rowSelection } : {}),
    },
    // The rows are one page of the list: a client-side sort would only reorder
    // that page while the header announced a sort of the whole list (aria-sort).
    enableSorting: false,
    enableRowSelection,
    getRowId: (row) => row.id,
    onRowSelectionChange: enableRowSelection
      ? handleRowSelectionChange
      : undefined,
  })

  const tableEl = (
    <Table
      table={table}
      onRowClick={onRowClick}
      hideHeader={hideHeader}
      getRowProps={
        editProps || selectedId
          ? (row) => ({
              ...(selectedId && row.id === selectedId
                ? { bg: 'blue.50', _dark: { bg: 'blue.900' } }
                : {}),
              ...(editProps ? { className: 'group' } : {}),
            })
          : undefined
      }
    />
  )

  if (hideHeader) {
    return <Box overflow="hidden">{tableEl}</Box>
  }

  return (
    <Card.Root>
      <Card.Body p="0">{tableEl}</Card.Body>
    </Card.Root>
  )
}
