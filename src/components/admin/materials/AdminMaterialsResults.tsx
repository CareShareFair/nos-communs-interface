import { useId, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuEye, LuPencil } from 'react-icons/lu'

import type { ListSpec } from '@/components/admin/list/core/listSpec'
import { ListResults } from '@/components/admin/list/ListResults'
import type { ListPeek } from '@/components/admin/list/peek/useListPeek'
import type { ListSelectionApi } from '@/components/admin/list/selection/useListSelection'
import { useRowKeySelection } from '@/components/admin/list/selection/useRowKeySelection'
import { AdminListTable } from '@/components/admin/list/table/AdminListTable'
import { useListGroups } from '@/components/admin/list/useListGroups'
import { useNavigate } from '@/routing'
import { type Command, useRegisterCommands } from '@/services/commands'

import type { AdminMaterialListRow } from './adminMaterialListRow'
import {
  AdminMaterialPeekContent,
  useAdminMaterialPeek,
} from './AdminMaterialPeek'
import { materialColumns } from './materialColumns'
import { materialEditHref, materialPublicHref } from './materialLinks'
import { MATERIAL_LIST_CONFIG } from './materialListConfig'
import type { AdminMaterialsListing } from './useAdminMaterialsList'
import type { MaterialRowMutations } from './useMaterialRowMutations'

/** The palette commands of the material whose preview is open. */
function usePeekCommands(material: AdminMaterialListRow | undefined) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const slug = material?.slug
  const name = material?.name ?? slug
  const commands = useMemo(
    (): Command[] =>
      slug
        ? [
            {
              id: 'peek.edit',
              title: t('admin:list.users.commands.edit', { name }),
              group: 'peek',
              icon: LuPencil,
              scope: 'peek',
              run: () => navigate(materialEditHref(slug)),
            },
            {
              id: 'peek.publicPage',
              title: t('admin:list.materials.commands.publicPage', { name }),
              group: 'peek',
              icon: LuEye,
              scope: 'peek',
              run: () => navigate(materialPublicHref(slug)),
            },
          ]
        : [],
    [slug, name, t, navigate]
  )
  useRegisterCommands(commands)
}

/** What answers the materials spec: a refusal, an error, or the table and its preview. */
export function AdminMaterialsResults({
  list,
  spec,
  onSpecChange,
  peek,
  selection,
  mutations,
  sortHintId,
}: {
  list: AdminMaterialsListing
  spec: ListSpec
  onSpecChange: (spec: ListSpec) => void
  peek: ListPeek
  selection: ListSelectionApi
  mutations: MaterialRowMutations
  sortHintId: string
}) {
  const { t } = useTranslation()
  const regionId = useId()
  // Grouped by category or network, the pairs bring their headers; otherwise the facets do.
  const flatSpec = useMemo(
    () => (list.grouped ? { ...spec, groupBy: null } : spec),
    [list.grouped, spec]
  )
  const flatGroups = useListGroups(MATERIAL_LIST_CONFIG, flatSpec, list.rows)
  // A material may be a row of several groups: the table keys rows by `rowKey`.
  const tableSelection = useRowKeySelection(
    list.rows,
    selection.rowSelection,
    selection.onRowSelectionChange
  )
  const peekData = useAdminMaterialPeek(peek.peekId, list.rows)
  usePeekCommands(peekData.material)
  const { forkAsTemplate, requestDelete, requestStatus } = mutations
  const columns = useMemo(
    () =>
      materialColumns({
        t,
        peekId: peek.peekId,
        peekRegionId: regionId,
        onOpenPeek: peek.open,
        onForkAsTemplate: (row) => void forkAsTemplate(row),
        onDelete: requestDelete,
        onToggleStatus: requestStatus,
      }),
    [
      t,
      peek.peekId,
      regionId,
      peek.open,
      forkAsTemplate,
      requestDelete,
      requestStatus,
    ]
  )

  return (
    <ListResults
      config={MATERIAL_LIST_CONFIG}
      spec={spec}
      onSpecChange={onSpecChange}
      refusal={list.refusal}
      error={list.error}
      onRetry={() => void list.refetch()}
      stale={list.stale}
      peek={peek}
      regionId={regionId}
      peekTitle={
        peekData.material?.name ??
        peekData.material?.slug ??
        t('admin:list.peek.title')
      }
      peekContent={<AdminMaterialPeekContent peek={peekData} />}
    >
      <AdminListTable
        config={MATERIAL_LIST_CONFIG}
        rows={list.rows}
        columns={columns}
        getRowId={(row) => row.rowKey}
        recordIdOf={(row) => row.id}
        spec={spec}
        onSpecChange={onSpecChange}
        emptyState={list.loading ? t('global:loading') : t('admin:list.empty')}
        sortHintId={sortHintId}
        groups={list.groups ?? flatGroups}
        peekId={peek.peekId}
        selection={{
          ...tableSelection,
          labelOf: (row) =>
            t('admin:list.selection.selectRow', {
              name: row.name ?? row.slug,
            }),
        }}
      />
    </ListResults>
  )
}
