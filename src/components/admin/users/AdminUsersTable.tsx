import { Stack, Text } from '@chakra-ui/react'
import type {
  ColumnDef,
  OnChangeFn,
  RowSelectionState,
} from '@tanstack/react-table'
import { type ReactNode, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import type { ListSpec } from '@/components/admin/list/core/listSpec'
import { useRowKeySelection } from '@/components/admin/list/selection/useRowKeySelection'
import {
  AdminListTable,
  columnIdOf,
} from '@/components/admin/list/table/AdminListTable'
import { PeekNameButton } from '@/components/admin/list/table/PeekNameButton'
import type { ListGroupHeader } from '@/components/admin/list/useListGroups'
import { ActionsCell } from '@/components/molecules/Table/User/ActionsCell'
import {
  type AdminUserTableRow,
  useAdminUserTableColumns,
} from '@/components/molecules/Table/User/useAdminUserTableColumns'

import type { AdminUserListRow } from './adminUserListRow'
import { userGroupColumns } from './userGroupColumns'
import { USER_LIST_CONFIG } from './userListConfig'

export interface AdminUsersTableProps {
  /** The displayed rows: a user grouped by community is a row of each of its groups. */
  rows: AdminUserListRow[]
  spec: ListSpec
  onSpecChange: (spec: ListSpec) => void
  canRemoveUserTotp: boolean
  onRequestRemoveUserTotp?: (row: AdminUserTableRow) => void
  onUserUpdated: () => void
  /** « Activer » / « Désactiver » of a row, through the admin operations. */
  onRequestStatus: (row: AdminUserTableRow) => void
  /** The row shown when there is none: headers, funnels and sort buttons stay in place. */
  emptyState: ReactNode
  /** Id of the text explaining Shift + click, read with each sort button. */
  sortHintId?: string
  /** The page's checked users, by id; the selection of every page lives in the list's store. */
  rowSelection: RowSelectionState
  onRowSelectionChange: OnChangeFn<RowSelectionState>
  /** Group headers by the index of the row they precede (`useListGroups`); null: ungrouped. */
  groups: Map<number, ListGroupHeader> | null
  /** The row whose preview is open, and the preview's region. */
  peekId: string | null
  peekRegionId: string
  onOpenPeek: (id: string, trigger: HTMLElement) => void
}

const nameOf = (user: AdminUserTableRow) =>
  `${user.firstname || ''} ${user.lastname}`.trim() || user.email

/**
 * The users table: the columns, cells and row actions of the former list
 * (`useAdminUserTableColumns`, `ActionsCell`), on the list engine's table (`AdminListTable`);
 * « Activer » / « Désactiver » go through the admin operations (`onRequestStatus`).
 * The name opens the preview, the e-mail stays beneath it; « Communautés » and « Réseaux »
 * follow the location.
 */
export function AdminUsersTable({
  rows,
  spec,
  onSpecChange,
  canRemoveUserTotp,
  onRequestRemoveUserTotp,
  onUserUpdated,
  onRequestStatus,
  emptyState,
  sortHintId,
  rowSelection,
  onRowSelectionChange,
  groups,
  peekId,
  peekRegionId,
  onOpenPeek,
}: AdminUsersTableProps) {
  const { t } = useTranslation()
  const baseColumns = useAdminUserTableColumns({
    canRemoveUserTotp,
    onRequestRemoveUserTotp,
    onUserUpdated,
    showActivityColumns: true,
  })
  const columns = useMemo(() => {
    const base = baseColumns as unknown as ColumnDef<AdminUserListRow>[]
    const at =
      base.findIndex((column) => columnIdOf(column) === 'postalCode') + 1
    return [
      ...base.slice(0, at),
      ...userGroupColumns(t),
      ...base.slice(at),
    ].map((column): ColumnDef<AdminUserListRow> =>
      columnIdOf(column) === 'actions'
        ? {
            ...column,
            cell: ({ row }) => (
              <ActionsCell
                user={row.original}
                onUserUpdated={onUserUpdated}
                onChangeStatus={onRequestStatus}
              />
            ),
          }
        : columnIdOf(column) === 'fullname'
          ? {
              ...column,
              cell: ({ row }) => (
                <Stack gap="1" align="flex-start">
                  <PeekNameButton
                    id={row.original.id}
                    expanded={row.original.id === peekId}
                    regionId={peekRegionId}
                    onOpen={onOpenPeek}
                  >
                    {nameOf(row.original)}
                  </PeekNameButton>
                  <Text fontSize="sm" color="fg.muted">
                    {row.original.email}
                  </Text>
                </Stack>
              ),
            }
          : column
    )
  }, [
    baseColumns,
    t,
    peekId,
    peekRegionId,
    onOpenPeek,
    onUserUpdated,
    onRequestStatus,
  ])

  // TanStack keys rows by `rowKey` (a user may be a row of several groups); the selection
  // holds users: checking one row checks the user's other rows too.
  const tableSelection = useRowKeySelection(
    rows,
    rowSelection,
    onRowSelectionChange
  )

  return (
    <AdminListTable
      config={USER_LIST_CONFIG}
      rows={rows}
      columns={columns}
      getRowId={(row) => row.rowKey}
      recordIdOf={(row) => row.id}
      spec={spec}
      onSpecChange={onSpecChange}
      emptyState={emptyState}
      sortHintId={sortHintId}
      groups={groups}
      peekId={peekId}
      selection={{
        ...tableSelection,
        labelOf: (row) =>
          t('admin:list.selection.selectRow', {
            name: row.fullname || row.email,
          }),
      }}
    />
  )
}
