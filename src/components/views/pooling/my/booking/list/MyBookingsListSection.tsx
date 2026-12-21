import { Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Pagination } from '@/components/ui/pagination'
import { useContext } from '@/hooks/useContext'
import type { useMyBookingsStore } from '@/hooks/useMyBookingsStore'
import type { PaginationInfo } from '@/hooks/usePagination'

import { BookingsEmptyState } from '../BookingsEmptyState'
import { BookingListRow } from './BookingListRow'
import { BookingListToolbar } from './BookingListToolbar'
import { BookingListChips } from './BookingListViews'
import type { BookingListView } from './bookingListViews'
import type { MyBookingRow } from './types'
import type { useBookingsBulkArchive } from './useBookingsBulkArchive'

type Props = {
  role: 'owner' | 'applicant'
  store: ReturnType<typeof useMyBookingsStore>
  counts: Partial<Record<BookingListView, number>>
  bookings: MyBookingRow[]
  loading: boolean
  hasData: boolean
  error: boolean
  pageInfo?: PaginationInfo | null
  totalCount: number
  selectable: boolean
  bulkActions: ReturnType<typeof useBookingsBulkArchive>
  onOpenPreview: (id: string, trigger: HTMLElement) => void
}

/** The list mode of "Mes réservations": search and views, the rows of the view, its pages. */
export const MyBookingsListSection = ({
  role,
  store,
  counts,
  bookings,
  loading,
  hasData,
  error,
  pageInfo,
  totalCount,
  selectable,
  bulkActions,
  onOpenPreview,
}: Props) => {
  const { t } = useTranslation()
  const { isCircle } = useContext()
  const narrowed =
    store.search.trim().length >= 2 ||
    store.picks.length > 0 ||
    store.period !== 'any'

  return (
    <>
      <BookingListToolbar
        side={role}
        scopeVariables={store.scopeVariables}
        search={store.search}
        picks={store.picks}
        period={store.period}
        onSearch={store.setSearch}
        onPick={store.addPick}
        onShortcut={store.applyShortcut}
        onRemovePick={store.removePick}
        onPeriod={store.setPeriod}
        onClear={store.clearNarrowing}
      />
      <BookingListChips
        side={role}
        view={store.view}
        counts={counts}
        onPick={store.setView}
      />
      {error ? (
        <div>{t('global:error')}</div>
      ) : loading && !hasData ? (
        // Only the first load: a refetch after an action keeps the rows (and the
        // dialogs they opened) mounted.
        <FullScreenLoader />
      ) : bookings.length > 0 ? (
        <Stack gap={2} as="ul" listStyleType="none">
          {bookings.map((booking) => (
            <li key={booking.id}>
              <BookingListRow
                booking={booking}
                side={role}
                selectable={selectable}
                selected={bulkActions.selectedItemIds.includes(booking.id)}
                onToggleSelected={bulkActions.toggleItemSelection}
                onOpenPreview={onOpenPreview}
              />
            </li>
          ))}
        </Stack>
      ) : (
        <BookingsEmptyState
          role={role}
          context={isCircle ? 'circle' : undefined}
          view={store.view}
          narrowed={narrowed}
          onClear={() => {
            store.clearNarrowing()
            store.setPeriod('any')
          }}
        />
      )}
      <Pagination
        pageInfo={pageInfo ?? undefined}
        totalCount={totalCount}
        pageSize={store.ui.pageSize}
        onNextPage={store.pagination.goToNextPage}
        onPreviousPage={store.pagination.goToPreviousPage}
        onPageSizeChange={store.handlePageSizeChange}
        pageSizeOptions={store.config.config.pageSizeOptions}
      />
    </>
  )
}
