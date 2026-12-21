import { Button } from '@chakra-ui/react'
import { useCallback, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPlus } from 'react-icons/lu'

import { AdminListScaffold } from '@/components/admin/list/AdminListScaffold'
import { fieldOf } from '@/components/admin/list/core/entityConfig'
import { useListExport } from '@/components/admin/list/export/ListExportButton'
import { useListCommands } from '@/components/admin/list/keyboard/useListCommands'
import { useListRowCommands } from '@/components/admin/list/keyboard/useListRowCommands'
import { useListPeek } from '@/components/admin/list/peek/useListPeek'
import { useListUrlState } from '@/components/admin/list/useListUrlState'
import { CreateNetworkModal } from '@/components/molecules/Form/Networks/CreateNetworkModal'
import { DuplicateNetworkFromTemplateModal } from '@/components/molecules/Form/Networks/DuplicateNetworkFromTemplateModal'
import { useAdminPageSize } from '@/hooks/Admin/useAdminPageSize'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

import type { AdminNetworkListRow } from './adminNetworkListRow'
import { AdminNetworksResults } from './AdminNetworksResults'
import { NETWORK_LIST_CONFIG } from './networkListConfig'
import { useSetNetworkTemplate } from './NetworkRowActions'
import {
  useAdminNetworksList,
  useRefreshAdminNetworks,
} from './useAdminNetworksList'

/**
 * `/admin/networks`: the list engine on networks (`AdminListScaffold`), its state in the URL.
 * Tiles by access (« ouvert / bientôt restreint / coupé », derived from the licence; never a
 * plan or a price), counters that link to the network's communities and members, a side
 * preview, CSV export, and the former list's row actions and « Créer un réseau ».
 */
export function AdminNetworksListPage() {
  const { t } = useTranslation()
  const { pageSize, setPageSize } = useAdminPageSize()
  const [state, actions] = useListUrlState(NETWORK_LIST_CONFIG)
  const { spec, page } = state
  const list = useAdminNetworksList(spec, page, pageSize)
  const refresh = useRefreshAdminNetworks()
  const exporter = useListExport(spec, state.ignored.length)
  const peek = useListPeek(state.peek, actions.setPeek)
  const setTemplate = useSetNetworkTemplate(refresh)
  const onSetTemplate = useCallback(
    (row: AdminNetworkListRow, isTemplate: boolean) =>
      void setTemplate(row, isTemplate),
    [setTemplate]
  )
  const [createOpen, setCreateOpen] = useState(false)
  const [cloneTarget, setCloneTarget] = useState<AdminNetworkListRow | null>(
    null
  )
  const addFilterRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const sortHintId = useId()
  const groupField = spec.groupBy
    ? fieldOf(NETWORK_LIST_CONFIG, spec.groupBy)
    : undefined

  useListCommands({
    config: NETWORK_LIST_CONFIG,
    state,
    actions,
    pageCount: Math.max(1, Math.ceil(list.shownTotal / pageSize)),
    addFilterRef,
    searchRef,
    exporter,
  })
  const editPathOf = useCallback(
    (id: string) => {
      const slug = list.rows.find((row) => row.id === id)?.slug
      return slug ? generatePath(AdminRoutes.NetworkEdit, { slug }) : null
    },
    [list.rows]
  )
  useListRowCommands({ containerRef: resultsRef, peek, editPathOf })

  return (
    <AdminListScaffold
      config={NETWORK_LIST_CONFIG}
      state={state}
      actions={actions}
      title={t('admin:networks.title')}
      headerActions={
        <Button colorPalette="brand" onClick={() => setCreateOpen(true)}>
          <LuPlus aria-hidden />
          {t('admin:networks.actions.create')}
        </Button>
      }
      totalCount={list.totalCount}
      shownTotal={list.shownTotal}
      resultsText={
        list.totalCount === undefined
          ? ''
          : t('admin:list.results', { count: list.totalCount })
      }
      groupHint={
        groupField
          ? t('admin:list.group.hint', { field: t(groupField.labelKey) })
          : undefined
      }
      exporter={exporter}
      addFilterRef={addFilterRef}
      searchRef={searchRef}
      sortHintId={sortHintId}
      pageSize={pageSize}
      onPageSizeChange={setPageSize}
      resultsRef={resultsRef}
      after={
        <>
          <CreateNetworkModal
            isOpen={createOpen}
            onClose={() => setCreateOpen(false)}
            onSuccess={refresh}
          />
          <DuplicateNetworkFromTemplateModal
            isOpen={!!cloneTarget}
            onClose={() => setCloneTarget(null)}
            templateNetworkId={cloneTarget?.id ?? ''}
            templateName={cloneTarget?.name ?? ''}
            onDuplicated={refresh}
          />
        </>
      }
    >
      <AdminNetworksResults
        list={list}
        spec={spec}
        onSpecChange={actions.setSpec}
        peek={peek}
        sortHintId={sortHintId}
        onSetTemplate={onSetTemplate}
        onClone={setCloneTarget}
      />
    </AdminListScaffold>
  )
}
