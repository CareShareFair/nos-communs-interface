import { Button } from '@chakra-ui/react'
import { useCallback, useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { accessTokenGrantsSuperAdmin } from '@/auth/parseJwtPayload'
import { useAuth } from '@/auth/useAuth'
import { AdminListScaffold } from '@/components/admin/list/AdminListScaffold'
import { fieldOf } from '@/components/admin/list/core/entityConfig'
import { useListExport } from '@/components/admin/list/export/ListExportButton'
import { useListPeek } from '@/components/admin/list/peek/useListPeek'
import { useListSelection } from '@/components/admin/list/selection/useListSelection'
import { useListUrlState } from '@/components/admin/list/useListUrlState'
import type { AdminUserTableRow } from '@/components/molecules/Table/User/useAdminUserTableColumns'
import { Tooltip } from '@/components/ui/tooltip'
import { AdminCreateFakeUserDialog } from '@/components/views/admin/users/AdminCreateFakeUserDialog'
import { AdminRemoveUserTotpDialog } from '@/components/views/admin/users/AdminRemoveUserTotpDialog'
import { useAdminPageSize } from '@/hooks/Admin/useAdminPageSize'

import { OperationBatchDialog } from '../operations/OperationBatchDialog'
import type { OperationRequest } from '../operations/operationPlans'
import { AdminUsersBulk } from './AdminUsersBulk'
import { AdminUsersResults } from './AdminUsersResults'
import { useAdminUsersCommands } from './useAdminUsersCommands'
import { useRefreshAdminUsers } from './useAdminUsersList'
import { resultsLabel, useAdminUsersListing } from './useAdminUsersListing'
import { USER_LIST_CONFIG } from './userListConfig'
import { userStatusRequest, userTargetOf } from './userOperations'
import { USERS_VALUE_TRANSPORT } from './useUsersValueTransport'

/**
 * `/admin/users`: the list engine on users (`AdminListScaffold`). Everything that says which
 * users are shown lives in the URL: a copied link reproduces the screen, Back restores the
 * previous one. The selection spans pages and feeds the bulk « Activer » / « Désactiver ». Row
 * actions are the former list's, but « Activer » / « Désactiver » go through the admin
 * operations, journalled and undoable; the name opens a side preview (`peek`), « Grouper
 * par » heads each value of a field, « Exporter en CSV » downloads the list.
 */
export function AdminUsersListPage() {
  const { t } = useTranslation()
  const { user: authUser, token } = useAuth()
  const isSuperAdmin =
    Boolean(authUser?.roles?.includes('ROLE_ADMIN')) ||
    accessTokenGrantsSuperAdmin(token)
  const { pageSize, setPageSize } = useAdminPageSize()
  const [state, actions] = useListUrlState(USER_LIST_CONFIG)
  const { spec, page } = state
  const list = useAdminUsersListing(spec, page, pageSize)
  const refresh = useRefreshAdminUsers()
  const exporter = useListExport(spec, state.ignored.length)
  // Users, once each: grouped by community, a user may be a row of several groups.
  const pageRows = useMemo(
    () =>
      [...new Map(list.rows.map((row) => [row.id, row])).values()].map(
        (row) => ({ id: row.id, label: row.fullname || row.email })
      ),
    [list.rows]
  )
  const selection = useListSelection(USER_LIST_CONFIG.entity, spec, pageRows)
  const peek = useListPeek(state.peek, actions.setPeek)
  const groupField = spec.groupBy
    ? fieldOf(USER_LIST_CONFIG, spec.groupBy)
    : undefined
  const addFilterRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const [removeTotpTarget, setRemoveTotpTarget] =
    useState<AdminUserTableRow | null>(null)
  const [createFakeOpen, setCreateFakeOpen] = useState(false)
  const [bulkTarget, setBulkTarget] = useState<boolean | null>(null)
  // « Activer » / « Désactiver » of one row or of the preview.
  const [rowRequest, setRowRequest] = useState<OperationRequest | null>(null)
  const requestStatus = useCallback(
    (user: AdminUserTableRow) =>
      setRowRequest(userStatusRequest(!user.enabled, [userTargetOf(user)])),
    []
  )
  const sortHintId = useId()

  useAdminUsersCommands({
    state,
    actions,
    rows: list.rows,
    selection,
    peek,
    pageCount: Math.max(1, Math.ceil(list.shownTotal / pageSize)),
    containerRef: resultsRef,
    addFilterRef,
    searchRef,
    exporter,
    onBulk: setBulkTarget,
  })

  return (
    <AdminListScaffold
      config={USER_LIST_CONFIG}
      state={state}
      actions={actions}
      title={t('admin:accountManagement.users.title')}
      headerActions={
        <Tooltip
          content={t(
            'admin:accountManagement.users.actions.createFake.tooltip'
          )}
        >
          <Button colorPalette="blue" onClick={() => setCreateFakeOpen(true)}>
            {t('admin:accountManagement.users.actions.createFake.button')}
          </Button>
        </Tooltip>
      }
      totalCount={list.totalCount}
      shownTotal={list.shownTotal}
      resultsText={resultsLabel(list, t)}
      groupHint={
        groupField
          ? t(
              groupField.multiValued
                ? 'admin:list.users.group.hint'
                : 'admin:list.group.hint',
              { field: t(groupField.labelKey) }
            )
          : undefined
      }
      exporter={exporter}
      addFilterRef={addFilterRef}
      searchRef={searchRef}
      sortHintId={sortHintId}
      pageSize={pageSize}
      onPageSizeChange={setPageSize}
      valueTransport={USERS_VALUE_TRANSPORT}
      onNavigateView={selection.clear}
      // Room under the pager for the selection bar, which floats over the page's bottom.
      bottomRoom={selection.count > 0}
      resultsRef={resultsRef}
      after={
        <>
          <AdminUsersBulk
            selection={selection}
            onChanged={refresh}
            target={bulkTarget}
            onTargetChange={setBulkTarget}
          />
          <OperationBatchDialog
            request={rowRequest}
            onClose={() => setRowRequest(null)}
            onApplied={refresh}
            onUndone={refresh}
          />
          <AdminRemoveUserTotpDialog
            user={removeTotpTarget}
            onOpenChange={(open) => !open && setRemoveTotpTarget(null)}
            onCompleted={refresh}
          />
          <AdminCreateFakeUserDialog
            open={createFakeOpen}
            onOpenChange={setCreateFakeOpen}
            onCompleted={refresh}
          />
        </>
      }
    >
      <AdminUsersResults
        list={list}
        spec={spec}
        onSpecChange={actions.setSpec}
        peek={peek}
        selection={selection}
        isSuperAdmin={isSuperAdmin}
        onRequestRemoveUserTotp={setRemoveTotpTarget}
        onUserUpdated={refresh}
        onRequestStatus={requestStatus}
        sortHintId={sortHintId}
      />
    </AdminListScaffold>
  )
}
