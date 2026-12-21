import type { AdminUserTableRow } from '@/components/molecules/Table/User/useAdminUserTableColumns'

export { namesOf } from '@/components/admin/list/namesOf'

/**
 * A row of the users list as displayed. Ungrouped, or grouped by a single-valued field, it is a
 * user (`rowKey` is its id). Grouped by community or network, a user is a row of each of its
 * groups: `rowKey` tells the rows apart, while selection, preview and actions use `id`.
 */
export type AdminUserListRow = AdminUserTableRow & {
  readonly rowKey: string
  /** Names of the user's validated communities, sorted by the server (`communityNames`). */
  readonly communityNames?: unknown
  /** Names of its networks, through a community or as a manager (`networkNames`). */
  readonly networkNames?: unknown
  /** The group of the row, grouped by a multi-valued field; null for « Sans communauté ». */
  readonly groupValue?: string | null
  readonly groupLabel?: string | null
}
