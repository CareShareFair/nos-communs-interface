import { useCallback, useId, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { AdminListScaffold } from '@/components/admin/list/AdminListScaffold'
import { fieldOf } from '@/components/admin/list/core/entityConfig'
import { useListExport } from '@/components/admin/list/export/ListExportButton'
import { useListCommands } from '@/components/admin/list/keyboard/useListCommands'
import { useListRowCommands } from '@/components/admin/list/keyboard/useListRowCommands'
import { useListPeek } from '@/components/admin/list/peek/useListPeek'
import { useListUrlState } from '@/components/admin/list/useListUrlState'
import { useAdminPageSize } from '@/hooks/Admin/useAdminPageSize'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

import { AdminCommunitiesResults } from './AdminCommunitiesResults'
import { COMMUNITY_LIST_CONFIG } from './communityListConfig'
import { useAdminCommunitiesList } from './useAdminCommunitiesList'

/**
 * `/admin/communities`: the list engine on communities (`AdminListScaffold`), its state in the
 * URL. Tiles by vitality (« nouvelle, active, en sommeil »), members and pending requests that
 * link to those users, a side preview, CSV export, and the former list's « Voir » / « Modifier ».
 */
export function AdminCommunitiesListPage() {
  const { t } = useTranslation()
  const { pageSize, setPageSize } = useAdminPageSize()
  const [state, actions] = useListUrlState(COMMUNITY_LIST_CONFIG)
  const { spec, page } = state
  const list = useAdminCommunitiesList(spec, page, pageSize)
  const exporter = useListExport(spec, state.ignored.length)
  const peek = useListPeek(state.peek, actions.setPeek)
  const addFilterRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const sortHintId = useId()
  const groupField = spec.groupBy
    ? fieldOf(COMMUNITY_LIST_CONFIG, spec.groupBy)
    : undefined

  useListCommands({
    config: COMMUNITY_LIST_CONFIG,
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
      return slug ? generatePath(AdminRoutes.CommunityEdit, { slug }) : null
    },
    [list.rows]
  )
  useListRowCommands({ containerRef: resultsRef, peek, editPathOf })

  return (
    <AdminListScaffold
      config={COMMUNITY_LIST_CONFIG}
      state={state}
      actions={actions}
      title={t('admin:communities.title')}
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
    >
      <AdminCommunitiesResults
        list={list}
        spec={spec}
        onSpecChange={actions.setSpec}
        peek={peek}
        sortHintId={sortHintId}
      />
    </AdminListScaffold>
  )
}
