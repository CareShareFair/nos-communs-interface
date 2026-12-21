import type { BookingListPeriod } from './bookingListFilters'
import type { BookingListView } from './bookingListViews'

/** A ready-made filter offered by the empty search box: a view and a period in one pick. */
export type BookingSearchShortcut = {
  /** Under pooling.booking.listView.search.shortcut. */
  key: string
  view: BookingListView
  period: BookingListPeriod
}

/** What each side looks for most, the most pressing first. */
export const BOOKING_SEARCH_SHORTCUTS: Record<
  'owner' | 'applicant',
  BookingSearchShortcut[]
> = {
  owner: [
    { key: 'late', view: 'late', period: 'any' },
    { key: 'requests', view: 'requests', period: 'any' },
    { key: 'today', view: 'all', period: 'today' },
    { key: 'week', view: 'all', period: 'week' },
  ],
  applicant: [
    { key: 'myRequests', view: 'requests', period: 'any' },
    { key: 'toReturn', view: 'ongoing', period: 'any' },
    { key: 'weekApplicant', view: 'all', period: 'week' },
  ],
}
