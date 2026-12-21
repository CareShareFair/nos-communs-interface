import type {
  MaterialBookingFilter_EndDate,
  MaterialBookingFilter_Exists,
  MaterialBookingFilter_Order,
  MaterialBookingFilter_StartDate,
} from '@/graphql/api/generated'
import {
  ACTIVE_BOOKING_STATUSES,
  FINISHED_BOOKING_STATUSES,
} from '@/utils/booking/bookingStatus'

/**
 * The views of "Mes réservations", each a chip and a counter. The confirmed bookings split into
 * four views that never overlap: to hand over (starting today or before, not handed over yet),
 * ongoing (handed over, not due yet), late (due before today) and upcoming (from tomorrow).
 */
export const BOOKING_LIST_VIEWS = [
  'all',
  'requests',
  'pickups',
  'ongoing',
  'late',
  'upcoming',
  'finished',
] as const

export type BookingListView = (typeof BOOKING_LIST_VIEWS)[number]

export function isBookingListView(value: unknown): value is BookingListView {
  return (BOOKING_LIST_VIEWS as readonly unknown[]).includes(value)
}

/** Local midnight today and tomorrow, as instants: a day booking ends at 00:00 of its last day. */
export function dayBounds(now: Date = new Date()) {
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)
  return {
    todayStart: today.toISOString(),
    tomorrowStart: tomorrow.toISOString(),
  }
}

export type BookingListViewFilters = {
  statuses?: string[]
  /** Operational view filter handled server-side (occurrence-aware for recurring bookings). */
  view?: 'pickups' | 'ongoing' | 'late' | 'upcoming'
  /** The API's own "due back before today", in the app's timezone: see the late view. */
  overdue?: boolean
  /** Custom period overlap filter handled server-side (occurrence-aware). */
  periodStart?: string
  periodEnd?: string
  exists?: MaterialBookingFilter_Exists[]
  startDate?: MaterialBookingFilter_StartDate[]
  endDate?: MaterialBookingFilter_EndDate[]
  order: MaterialBookingFilter_Order[]
}

/** What the list query asks for in a view, the most pressing first. */
export function viewFilters(
  view: BookingListView,
  _now: Date = new Date()
): BookingListViewFilters {
  // createdAt breaks the ties (day bookings share their midnight): without a unique order the
  // API's offset pages could repeat a booking and skip another.
  const tieBreak = { createdAt: 'DESC' }
  const soonestFirst = [{ startDate: 'ASC' }, tieBreak]
  const dueFirst = [{ endDate: 'ASC' }, tieBreak]

  switch (view) {
    case 'requests':
      // A counter proposal made once the material left (a new price) is an ongoing loan.
      return {
        statuses: ['pending', 'counter_proposal'],
        exists: [{ pickedUpAt: false }],
        order: soonestFirst,
      }
    case 'pickups':
      return {
        view: 'pickups',
        order: soonestFirst,
      }
    case 'ongoing':
      return {
        view: 'ongoing',
        order: dueFirst,
      }
    case 'late':
      return {
        view: 'late',
        order: dueFirst,
      }
    case 'upcoming':
      return {
        view: 'upcoming',
        order: soonestFirst,
      }
    case 'finished':
      return {
        statuses: [...FINISHED_BOOKING_STATUSES],
        order: [{ startDate: 'DESC' }, tieBreak],
      }
    case 'all':
    default:
      return { statuses: [...ACTIVE_BOOKING_STATUSES], order: soonestFirst }
  }
}

/** The views worth a counter card at the top, per side. */
export const COUNTER_VIEWS: Record<'owner' | 'applicant', BookingListView[]> = {
  owner: ['requests', 'pickups', 'late', 'ongoing'],
  applicant: ['requests', 'upcoming', 'ongoing', 'late'],
}
