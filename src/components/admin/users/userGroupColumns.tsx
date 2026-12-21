import type { ColumnDef } from '@tanstack/react-table'

import { GroupNamesCell } from '@/components/admin/list/table/NamesCell'

import { type AdminUserListRow, namesOf } from './adminUserListRow'

const COLUMNS: {
  id: string
  names: (row: AdminUserListRow) => unknown
  labelKey: string
}[] = [
  {
    id: 'communities',
    names: (row) => row.communityNames,
    labelKey: 'admin:list.users.fields.communities',
  },
  {
    id: 'networks',
    names: (row) => row.networkNames,
    labelKey: 'admin:list.users.fields.networks',
  },
]

/** The « Communautés » and « Réseaux » columns, read from the names each row carries. */
export function userGroupColumns(
  t: (key: string) => string
): ColumnDef<AdminUserListRow>[] {
  return COLUMNS.map(({ id, names, labelKey }) => ({
    id,
    // TanStack sorts only a column that has an accessor; the server does the sorting.
    accessorFn: (row) => namesOf(names(row)).join(', '),
    header: () => <span>{t(labelKey)}</span>,
    cell: ({ row }) => <GroupNamesCell names={namesOf(names(row.original))} />,
    size: 220,
    meta: { textAlign: 'left' },
  }))
}
