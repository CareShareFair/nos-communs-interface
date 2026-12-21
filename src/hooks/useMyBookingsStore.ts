import { useCallback, useMemo, useState } from 'react'

import {
  type BookingListPeriod,
  type BookingListPick,
  isBookingListPeriod,
  withPeriod,
} from '@/components/views/pooling/my/booking/list/bookingListFilters'
import {
  type BookingListView,
  isBookingListView,
  viewFilters,
} from '@/components/views/pooling/my/booking/list/bookingListViews'
import {
  type BookingsMode,
  isBookingsMode,
} from '@/components/views/pooling/my/booking/list/bookingsMode'
import { BookingScope } from '@/graphql/api/generated'
import { useMyBookingsListViewStore } from '@/stores/listViewConfigs'
import {
  ACTIVE_BOOKING_STATUSES,
  FINISHED_BOOKING_STATUSES,
} from '@/utils/booking/bookingStatus'

import { usePagination } from './usePagination'

/**
 * State of "Mes réservations": the view (chip) picked, the community filters and the page, turned
 * into the variables of the list query and of the counters query.
 */
export function useMyBookingsStore(role: 'owner' | 'applicant', slug?: string) {
  const store = useMyBookingsListViewStore()
  const pagination = usePagination({ pageSize: store.pageSize })
  // "Today" is taken once per visit: the views would otherwise shift under the user's eyes.
  const [now] = useState(() => new Date())

  const view: BookingListView = isBookingListView(store.filters?.view)
    ? store.filters.view
    : 'all'
  const period: BookingListPeriod = isBookingListPeriod(store.filters?.period)
    ? store.filters.period
    : 'any'
  const mode: BookingsMode = isBookingsMode(store.filters?.mode)
    ? store.filters.mode
    : 'list'
  const circleSlugs = store.filters?.selectedNetworkCircleSlugs
  const filterByMyRequests = Boolean(store.filters?.filterByMyRequests)
  // The words searched and the filters picked from suggestions last for the visit only.
  const [search, setSearchState] = useState('')
  const [picks, setPicksState] = useState<BookingListPick[]>([])

  const narrowing = useMemo(() => {
    const words = search.trim()
    return {
      search: words.length >= 2 ? words : undefined,
      materialSlug: picks.find((p) => p.kind === 'material')?.slug,
      personSlugs: picks.some((p) => p.kind === 'person')
        ? picks.filter((p) => p.kind === 'person').map((p) => p.slug)
        : undefined,
      circleSlug: picks.find((p) => p.kind === 'circle')?.slug,
    }
  }, [search, picks])

  const scopeVariables = useMemo(
    () => ({
      scope: role === 'owner' ? BookingScope.AsOwner : BookingScope.AsApplicant,
      circleSlugs,
      ...(role === 'applicant' && filterByMyRequests && slug ? { slug } : {}),
    }),
    [role, circleSlugs, filterByMyRequests, slug]
  )

  const queryVariables = useMemo(
    () => ({
      ...scopeVariables,
      ...narrowing,
      ...withPeriod(viewFilters(view, now), period, now),
      afterCursor: pagination.afterCursor,
      beforeCursor: pagination.beforeCursor,
      first: store.pageSize,
    }),
    [
      scopeVariables,
      narrowing,
      view,
      period,
      now,
      pagination.afterCursor,
      pagination.beforeCursor,
      store.pageSize,
    ]
  )

  const countsVariables = useMemo(
    () => ({
      ...scopeVariables,
      ...narrowing,
      active: [...ACTIVE_BOOKING_STATUSES],
      finished: [...FINISHED_BOOKING_STATUSES],
    }),
    [scopeVariables, narrowing]
  )

  // A cursor only makes sense for the result set it came from: reset it in the
  // same update as the filters so no request goes out with a stale cursor.
  const { updateFilters: storeUpdateFilters } = store
  const { resetPagination } = pagination
  const updateFilters = useCallback(
    (nextFilters: Parameters<typeof storeUpdateFilters>[0]) => {
      resetPagination()
      storeUpdateFilters(nextFilters)
    },
    [resetPagination, storeUpdateFilters]
  )
  const setView = useCallback(
    (next: BookingListView) => updateFilters({ view: next }),
    [updateFilters]
  )
  const setMode = useCallback(
    (next: BookingsMode) => updateFilters({ mode: next }),
    [updateFilters]
  )
  const setPeriod = useCallback(
    (next: BookingListPeriod) => updateFilters({ period: next }),
    [updateFilters]
  )
  // A search shortcut sets the view and the period together, in one page reset.
  const applyShortcut = useCallback(
    (shortcut: { view: BookingListView; period: BookingListPeriod }) =>
      updateFilters({ view: shortcut.view, period: shortcut.period }),
    [updateFilters]
  )
  const setSearch = useCallback(
    (next: string) => {
      resetPagination()
      setSearchState(next)
    },
    [resetPagination]
  )
  // One material and one community at a time; people add up.
  const addPick = useCallback(
    (pick: BookingListPick) => {
      resetPagination()
      setSearchState('')
      setPicksState((current) => [
        ...current.filter(
          (p) =>
            !(
              p.kind === pick.kind &&
              (p.kind !== 'person' || p.slug === pick.slug)
            )
        ),
        pick,
      ])
    },
    [resetPagination]
  )
  const removePick = useCallback(
    (pick: BookingListPick) => {
      resetPagination()
      setPicksState((current) =>
        current.filter((p) => !(p.kind === pick.kind && p.slug === pick.slug))
      )
    },
    [resetPagination]
  )
  const clearNarrowing = useCallback(() => {
    resetPagination()
    setSearchState('')
    setPicksState([])
  }, [resetPagination])

  const handlePageSizeChange = (newPageSize: number) => {
    store.handlePageSizeChange(newPageSize)
    pagination.resetPagination()
  }

  return {
    ui: store,
    filters: store,
    config: store,
    pagination,
    view,
    setView,
    mode,
    setMode,
    period,
    setPeriod,
    applyShortcut,
    search,
    setSearch,
    picks,
    addPick,
    removePick,
    clearNarrowing,
    scopeVariables,
    queryVariables,
    countsVariables,
    updateFilters,
    handlePageSizeChange,
  }
}
