import { useId, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPencil } from 'react-icons/lu'

import type { ListSpec } from '@/components/admin/list/core/listSpec'
import { ListResults } from '@/components/admin/list/ListResults'
import type { ListPeek } from '@/components/admin/list/peek/useListPeek'
import type { useListSelection } from '@/components/admin/list/selection/useListSelection'
import { useListGroups } from '@/components/admin/list/useListGroups'
import type { AdminUserTableRow } from '@/components/molecules/Table/User/useAdminUserTableColumns'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate } from '@/routing'
import { type Command, useRegisterCommands } from '@/services/commands'

import { AdminUserPeekContent, useAdminUserPeek } from './AdminUserPeek'
import { AdminUsersTable } from './AdminUsersTable'
import type { AdminUsersListing } from './useAdminUsersListing'
import { USER_LIST_CONFIG } from './userListConfig'

/**
 * What answers the spec: the server's refusal, an error, or the table with its group headers
 * and the side preview of the row whose name was opened.
 */
export function AdminUsersResults({
  list,
  spec,
  onSpecChange,
  peek,
  selection,
  isSuperAdmin,
  onRequestRemoveUserTotp,
  onUserUpdated,
  onRequestStatus,
  sortHintId,
}: {
  list: AdminUsersListing
  spec: ListSpec
  onSpecChange: (spec: ListSpec) => void
  peek: ListPeek
  selection: ReturnType<typeof useListSelection>
  isSuperAdmin: boolean
  onRequestRemoveUserTotp: (row: AdminUserTableRow) => void
  onUserUpdated: () => void
  onRequestStatus: (row: AdminUserTableRow) => void
  sortHintId: string
}) {
  const { t } = useTranslation()
  const regionId = useId()
  // Grouped by community, the pairs bring their headers; otherwise the facets do.
  const flatSpec = useMemo(
    () => (list.grouped ? { ...spec, groupBy: null } : spec),
    [list.grouped, spec]
  )
  const flatGroups = useListGroups(USER_LIST_CONFIG, flatSpec, list.rows)
  const peekData = useAdminUserPeek(peek.peekId, list.rows)
  // An admin reads every user's full name, whatever their abbreviated-name preference.
  const peekUser = peekData.user
  const peekName = peekUser
    ? peekUser.fullname || peekUser.email
    : t('admin:list.peek.title')

  // While a preview is open, the palette offers to edit its user.
  const navigate = useNavigate()
  const peekSlug = peekUser?.slug
  const peekCommands = useMemo(
    (): Command[] =>
      peekSlug
        ? [
            {
              id: 'peek.edit',
              title: t('admin:list.users.commands.edit', { name: peekName }),
              group: 'peek',
              icon: LuPencil,
              scope: 'peek',
              run: () =>
                navigate(
                  generatePath(AdminRoutes.UserEdit, { slug: peekSlug })
                ),
            },
          ]
        : [],
    [peekSlug, peekName, t, navigate]
  )
  useRegisterCommands(peekCommands)

  return (
    <ListResults
      config={USER_LIST_CONFIG}
      spec={spec}
      onSpecChange={onSpecChange}
      refusal={list.refusal}
      error={list.error}
      onRetry={() => void list.refetch()}
      stale={list.stale}
      peek={peek}
      regionId={regionId}
      peekTitle={peekName}
      peekContent={
        <AdminUserPeekContent
          peek={peekData}
          onUserUpdated={onUserUpdated}
          onRequestStatus={onRequestStatus}
        />
      }
    >
      <AdminUsersTable
        rows={list.rows}
        spec={spec}
        onSpecChange={onSpecChange}
        canRemoveUserTotp={isSuperAdmin}
        onRequestRemoveUserTotp={
          isSuperAdmin ? onRequestRemoveUserTotp : undefined
        }
        onUserUpdated={onUserUpdated}
        onRequestStatus={onRequestStatus}
        emptyState={list.loading ? t('global:loading') : t('admin:list.empty')}
        sortHintId={sortHintId}
        rowSelection={selection.rowSelection}
        onRowSelectionChange={selection.onRowSelectionChange}
        groups={list.groups ?? flatGroups}
        peekId={peek.peekId}
        peekRegionId={regionId}
        onOpenPeek={peek.open}
      />
    </ListResults>
  )
}
