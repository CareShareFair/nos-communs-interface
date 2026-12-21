import { visibleStatusActions } from '@/components/atoms/Button/material/booking/BookingStatusActionButton/bookingStatusActionUtils'

/** What a lender can do to several bookings at once, in the order of the bar's buttons. */
export const BULK_TRANSITIONS = [
  'reject',
  'confirm',
  'return',
  'close',
] as const

export type BulkTransition = (typeof BULK_TRANSITIONS)[number]

type Transitionable = {
  endDate?: string | null
  currentOccurrence?: { endDate?: string | null } | null
  statusTransitionAvailables?: unknown
}

/**
 * The transitions every selected booking offers on its own row (a return or a closing waits for
 * the booking's end there too). One booking that cannot take a transition hides it: the bar only
 * shows what applies to the whole selection.
 */
export function commonBulkTransitions(
  bookings: readonly Transitionable[],
  now: Date = new Date()
): BulkTransition[] {
  if (bookings.length === 0) {
    return []
  }
  const offered = bookings.map((booking) =>
    visibleStatusActions(
      Array.isArray(booking.statusTransitionAvailables)
        ? (booking.statusTransitionAvailables as string[])
        : null,
      {
        endDate: booking.currentOccurrence?.endDate ?? booking.endDate,
        blockedActions: [],
        now,
      }
    )
  )
  return BULK_TRANSITIONS.filter((transition) =>
    offered.every((actions) => actions.includes(transition))
  )
}
