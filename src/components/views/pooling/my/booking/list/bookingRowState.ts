import { bookingFocus, type FocusableOccurrence } from './bookingFocus'

/** How urgent a row looks: late returns first, then what happens today, then requests. */
export type BookingRowTone = 'late' | 'today' | 'request' | 'neutral' | 'muted'

export type BookingRowHint = {
  /** Under pooling.booking.listView.hint. */
  key: string
  count?: number
}

export type BookingRowState = {
  tone: BookingRowTone
  hint: BookingRowHint | null
}

type RowBooking = {
  status: string
  startDate: string
  endDate: string
  pickedUpAt?: string | null
  createdAt?: string | null
  currentOccurrence?: FocusableOccurrence | null
}

const DAY = 86_400_000

/** Whole local days from today to the day of `date`: 0 today, 1 tomorrow, -1 yesterday. */
export function daysFromToday(date: string, now: Date = new Date()): number {
  const day = new Date(date)
  day.setHours(0, 0, 0, 0)
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  return Math.round((day.getTime() - today.getTime()) / DAY)
}

/**
 * What a row of "Mes réservations" says about where the booking stands, relative to today. A day
 * booking ends at 00:00 of its last day, so comparing days (not instants) keeps it due all day.
 */
export function bookingRowState(
  booking: RowBooking,
  side: 'owner' | 'applicant',
  now: Date = new Date()
): BookingRowState {
  const focus = bookingFocus(booking)
  const startIn = daysFromToday(focus.startDate, now)
  const endIn = daysFromToday(focus.endDate, now)

  switch (booking.status) {
    case 'pending': {
      const ago = booking.createdAt
        ? Math.max(0, -daysFromToday(booking.createdAt, now))
        : null
      if (side === 'applicant') {
        return {
          tone: 'neutral',
          hint: ago === null ? null : { key: 'sent', count: ago },
        }
      }
      // A request whose start has passed can only be answered late; one starting within the
      // week needs an answer soon.
      if (startIn < 0) {
        return { tone: 'request', hint: { key: 'startPassed' } }
      }
      const soon = startIn <= 7
      return {
        tone: 'request',
        hint: soon
          ? { key: 'startsIn', count: Math.max(0, startIn) }
          : ago === null
            ? null
            : { key: 'received', count: ago },
      }
    }
    case 'counter_proposal':
      // Renegotiated once the material left: the loan runs on, and may be late.
      if (focus.pickedUpAt && endIn < 0) {
        return { tone: 'late', hint: { key: 'late', count: -endIn } }
      }
      return side === 'owner'
        ? { tone: 'neutral', hint: { key: 'awaitingBorrower' } }
        : { tone: 'request', hint: { key: 'proposalToReview' } }
    case 'confirmed': {
      if (endIn < 0) {
        return { tone: 'late', hint: { key: 'late', count: -endIn } }
      }
      if (focus.pickedUpAt) {
        return endIn === 0
          ? { tone: 'today', hint: { key: 'returnToday' } }
          : { tone: 'neutral', hint: { key: 'returnIn', count: endIn } }
      }
      if (startIn < 0) {
        return { tone: 'today', hint: { key: 'pickupMissing' } }
      }
      if (startIn === 0) {
        return { tone: 'today', hint: { key: 'pickupToday' } }
      }
      return { tone: 'neutral', hint: { key: 'pickupIn', count: startIn } }
    }
    case 'returned':
      return { tone: 'muted', hint: { key: 'returned' } }
    case 'closed':
      return { tone: 'muted', hint: { key: 'archived' } }
    case 'canceled':
    case 'rejected':
      return { tone: 'muted', hint: null }
    default:
      return { tone: 'neutral', hint: null }
  }
}
