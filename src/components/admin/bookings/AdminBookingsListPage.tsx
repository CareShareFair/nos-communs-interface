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

import { AdminBookingsResults } from './AdminBookingsResults'
import { materialPageHref } from './bookingLinks'
import { BOOKING_LIST_CONFIG } from './bookingListConfig'
import { useAdminBookingsList } from './useAdminBookingsList'

/**
 * `/admin/bookings`: the list engine on bookings (`AdminListScaffold`), its state in the URL.
 * Read only: every booking, dedicated spaces included, never a status change, no contract, no
 * discussion. Tiles by status, late returns and old requests as quick filters, a side preview
 * with the records around a booking, CSV export.
 */
export function AdminBookingsListPage() {
  const { t } = useTranslation()
  const { pageSize, setPageSize } = useAdminPageSize()
  const [state, actions] = useListUrlState(BOOKING_LIST_CONFIG)
  const { spec, page } = state
  const list = useAdminBookingsList(spec, page, pageSize)
  const exporter = useListExport(spec, state.ignored.length)
  const peek = useListPeek(state.peek, actions.setPeek)
  const addFilterRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const sortHintId = useId()
  const groupField = spec.groupBy
    ? fieldOf(BOOKING_LIST_CONFIG, spec.groupBy)
    : undefined

  useListCommands({
    config: BOOKING_LIST_CONFIG,
    state,
    actions,
    pageCount: Math.max(1, Math.ceil(list.shownTotal / pageSize)),
    addFilterRef,
    searchRef,
    exporter,
  })
  // `o` opens the material's public page: a booking has no admin page.
  const pagePathOf = useCallback(
    (id: string) => {
      const slug = list.rows.find((row) => row.id === id)?.material?.slug
      return slug ? materialPageHref(slug) : null
    },
    [list.rows]
  )
  useListRowCommands({ containerRef: resultsRef, peek, editPathOf: pagePathOf })

  return (
    <AdminListScaffold
      config={BOOKING_LIST_CONFIG}
      state={state}
      actions={actions}
      title={t('admin:list.bookings.title')}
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
      <AdminBookingsResults
        list={list}
        spec={spec}
        onSpecChange={actions.setSpec}
        peek={peek}
        sortHintId={sortHintId}
      />
    </AdminListScaffold>
  )
}
