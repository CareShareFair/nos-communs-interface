import { useCallback, useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'
import { AdminListScaffold } from '@/components/admin/list/AdminListScaffold'
import { fieldOf } from '@/components/admin/list/core/entityConfig'
import { useListExport } from '@/components/admin/list/export/ListExportButton'
import { useListPeek } from '@/components/admin/list/peek/useListPeek'
import { useListSelection } from '@/components/admin/list/selection/useListSelection'
import { useListUrlState } from '@/components/admin/list/useListUrlState'
import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { useAdminPageSize } from '@/hooks/Admin/useAdminPageSize'

import { OperationBatchDialog } from '../operations/OperationBatchDialog'
import { AdminMaterialsBulk } from './AdminMaterialsBulk'
import { AdminMaterialsResults } from './AdminMaterialsResults'
import { MATERIAL_LIST_CONFIG } from './materialListConfig'
import {
  materialsResultsLabel,
  useAdminMaterialsList,
  useRefreshAdminMaterials,
} from './useAdminMaterialsList'
import { useAdminMaterialsCommands } from './useAdminMaterialsCommands'
import { useMaterialRowMutations } from './useMaterialRowMutations'
import { MATERIALS_VALUE_TRANSPORT } from './useMaterialsValueTransport'

const D = 'admin:materials.actions.delete'
const NO_PROGRESS = { completed: 0, total: 0, percentage: 0 }

/**
 * `/admin/materials`: the list engine on materials (`AdminListScaffold`), its state in the URL.
 * Tiles by status, quick filters and views for the materials that need care, a side preview, CSV
 * export, a selection across pages for the bulk deletion, « Appliquer la catégorie »,
 * « Mettre en pause » and « Publier », and the former list's row actions plus pause/publish.
 */
export function AdminMaterialsListPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { pageSize, setPageSize } = useAdminPageSize()
  const [state, actions] = useListUrlState(MATERIAL_LIST_CONFIG)
  const { spec, page } = state
  const list = useAdminMaterialsList(spec, page, pageSize)
  const refresh = useRefreshAdminMaterials()
  const mutations = useMaterialRowMutations(refresh)
  const exporter = useListExport(spec, state.ignored.length)
  // Materials, once each: grouped by category, a material may be a row of several groups.
  const pageRows = useMemo(
    () =>
      [...new Map(list.rows.map((row) => [row.id, row])).values()].map(
        (row) => ({ id: row.id, label: row.name ?? row.slug })
      ),
    [list.rows]
  )
  const selection = useListSelection(MATERIAL_LIST_CONFIG.entity, spec, pageRows)
  const peek = useListPeek(state.peek, actions.setPeek)
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)
  const addFilterRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const sortHintId = useId()
  const groupField = spec.groupBy
    ? fieldOf(MATERIAL_LIST_CONFIG, spec.groupBy)
    : undefined

  useAdminMaterialsCommands({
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
    onBulkDelete: useCallback(() => setBulkDeleteOpen(true), []),
  })

  return (
    <AdminListScaffold
      config={MATERIAL_LIST_CONFIG}
      state={state}
      actions={actions}
      title={t('admin:materials.title')}
      totalCount={list.totalCount}
      shownTotal={list.shownTotal}
      resultsText={materialsResultsLabel(list, t)}
      groupHint={
        groupField
          ? t(
              groupField.multiValued
                ? 'admin:list.materials.group.hint'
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
      valueTransport={MATERIALS_VALUE_TRANSPORT}
      onNavigateView={selection.clear}
      // Room under the pager for the selection bar, which floats over the page's bottom.
      bottomRoom={selection.count > 0}
      resultsRef={resultsRef}
      after={
        <>
          <AdminMaterialsBulk
            selection={selection}
            onChanged={refresh}
            deleteOpen={bulkDeleteOpen}
            onDeleteOpenChange={setBulkDeleteOpen}
          />
          <OperationBatchDialog
            request={mutations.statusRequest}
            onClose={mutations.closeStatus}
            onApplied={refresh}
            onUndone={refresh}
          />
          <ConfirmDialog
            title={t(`${D}.confirm.title`, { context: user?.gender })}
            description={t(`${D}.confirm.body`, { context: user?.gender })}
            confirmLabelKey={`${D}.confirm.button`}
            onConfirm={() => void mutations.confirmDelete()}
            open={mutations.deleteTarget !== null}
            setOpen={(open) => !open && mutations.cancelDelete()}
            isActive={mutations.deleting}
            progress={NO_PROGRESS}
          />
        </>
      }
    >
      <AdminMaterialsResults
        list={list}
        spec={spec}
        onSpecChange={actions.setSpec}
        peek={peek}
        selection={selection}
        mutations={mutations}
        sortHintId={sortHintId}
      />
    </AdminListScaffold>
  )
}
