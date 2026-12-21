import { useEffect, useState } from 'react'

import {
  type BookingHistoryItem,
  fetchBookingHistory,
} from './adminOperationsApi'
import { recordKeyOf } from './operationPlans'
import { useAdminOperationsAuth } from './useAdminOperationsAuth'

export interface BookingHistoryState {
  readonly items: readonly BookingHistoryItem[]
  readonly loading: boolean
  readonly failed: boolean
}

/**
 * The history of a booking (`GET /admin/bookings/{id}/history`), read again when `version`
 * changes (after an action on it). An answer for another booking is dropped.
 */
export function useBookingHistory(
  bookingId: string | null,
  version = 0,
  { fetchImpl }: { fetchImpl?: typeof fetch } = {}
): BookingHistoryState {
  const authOf = useAdminOperationsAuth()
  const [state, setState] = useState<
    BookingHistoryState & { key: string | null }
  >({ key: null, items: [], loading: false, failed: false })
  const key = bookingId ? `${bookingId}#${version}` : null

  useEffect(() => {
    if (!bookingId) return
    let cancelled = false
    fetchBookingHistory(recordKeyOf(bookingId), authOf(), fetchImpl).then(
      (history) =>
        !cancelled &&
        setState({ key, items: history.items, loading: false, failed: false }),
      () =>
        !cancelled && setState({ key, items: [], loading: false, failed: true })
    )
    return () => {
      cancelled = true
    }
    // authOf changes with the token: the history is not read again for that.
  }, [bookingId, key, fetchImpl])

  if (!key) return { items: [], loading: false, failed: false }
  // Until the answer for this booking arrives, the previous one is kept on screen, marked loading.
  if (state.key !== key)
    return {
      items: state.key?.startsWith(`${bookingId}#`) ? state.items : [],
      loading: true,
      failed: false,
    }
  return state
}
