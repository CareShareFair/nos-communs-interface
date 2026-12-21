import { Card } from '@chakra-ui/react'
import {
  getCoreRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from '@tanstack/react-table'
import React from 'react'

import { Table } from '@/components/molecules/Table/Table'
import { AdminUserTable_UserFragment } from '@/graphql/api/generated'

import {
  AdminUserTableColumnsOptions,
  AdminUserTableRow,
  useAdminUserTableColumns,
} from './useAdminUserTableColumns'

/**
 * Column ids the API can sort on. They match the column ids declared in
 * useAdminUserTableColumns, so a sortable column and its server-side order key
 * can never drift apart.
 */
export const USER_SORT_FIELDS = [
  'fullname',
  'postalCode',
  'enabled',
  'createdAt',
  'lastLoginAt',
  'managedMaterialsCount',
  'bookingsAsOwnerCount',
  'bookingsAsBorrowerCount',
] as const

export type UserSortField = (typeof USER_SORT_FIELDS)[number]

const isUserSortField = (columnId: string): columnId is UserSortField =>
  USER_SORT_FIELDS.includes(columnId as UserSortField)

// Memoized columns component to prevent re-creation
const MemoizedAdminUserTable = React.memo(
  ({
    users,
    sorting: controlledSorting,
    onSortChange,
    canRemoveUserTotp,
    onRequestRemoveUserTotp,
    onUserUpdated,
    showActivityColumns,
  }: AdminUserTableProps) => {
    const columns = useAdminUserTableColumns({
      canRemoveUserTotp,
      onRequestRemoveUserTotp,
      onUserUpdated,
      showActivityColumns,
    })
    // Server-side sorting keeps its state in the view: this table is unmounted while a
    // sorted page loads, so an internal state would reset on every sort and the second
    // click on a header would repeat the first direction instead of reversing it.
    const [uncontrolledSorting, setUncontrolledSorting] =
      React.useState<SortingState>([])
    const sorting = controlledSorting ?? uncontrolledSorting

    const handleSortingChange = React.useCallback(
      (updater: SortingState | ((old: SortingState) => SortingState)) => {
        const nextSorting =
          typeof updater === 'function' ? updater(sorting) : updater

        setUncontrolledSorting(nextSorting)

        const sort = nextSorting[0]
        if (sort && onSortChange && isUserSortField(sort.id)) {
          onSortChange(sort.id, sort.desc ? 'desc' : 'asc')
        }
      },
      [onSortChange, sorting]
    )

    const table = useReactTable<AdminUserTableRow>({
      data: users,
      columns,
      getCoreRowModel: getCoreRowModel(),
      getSortedRowModel: getSortedRowModel(),
      onSortingChange: handleSortingChange,
      state: {
        sorting,
      },
      enableSorting: true,
      manualSorting: !!onSortChange,
    })

    return (
      <Card.Root>
        <Card.Body p="0">
          <Table table={table} />
        </Card.Body>
      </Card.Root>
    )
  },
  (prevProps, nextProps) => {
    // Custom comparison function for React.memo
    if (prevProps.users.length !== nextProps.users.length) return false
    if (prevProps.sorting !== nextProps.sorting) return false
    if (prevProps.onSortChange !== nextProps.onSortChange) return false
    if (prevProps.canRemoveUserTotp !== nextProps.canRemoveUserTotp)
      return false
    if (prevProps.onRequestRemoveUserTotp !== nextProps.onRequestRemoveUserTotp)
      return false
    if (prevProps.onUserUpdated !== nextProps.onUserUpdated) return false
    if (prevProps.showActivityColumns !== nextProps.showActivityColumns)
      return false

    // Compare users by reference first (fastest)
    if (prevProps.users === nextProps.users) return true

    // Apollo hands out frozen objects from the normalized cache: any field change
    // produces a new node reference. Comparing references therefore covers every
    // displayed field, where an explicit field-by-field list would silently go stale
    // each time a column is added.
    return prevProps.users.every(
      (user, index) => user === nextProps.users[index]
    )
  }
)

interface AdminUserTableProps {
  users: AdminUserTable_UserFragment[]
  /** Controlled sort state — required for server-side sorting, see handleSortingChange. */
  sorting?: SortingState
  onSortChange?: (field: UserSortField, direction: 'asc' | 'desc') => void
  canRemoveUserTotp?: boolean
  onRequestRemoveUserTotp?: AdminUserTableColumnsOptions['onRequestRemoveUserTotp']
  onUserUpdated?: () => void
  showActivityColumns?: AdminUserTableColumnsOptions['showActivityColumns']
}

// Export the memoized component as the main component
export const AdminUserTable = MemoizedAdminUserTable
