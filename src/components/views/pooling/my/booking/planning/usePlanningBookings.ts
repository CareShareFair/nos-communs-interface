import { useQuery } from '@apollo/client/react'

import {
  type BookingScope,
  MyBookingsPlanningDocument,
} from '@/graphql/api/generated'
import { ACTIVE_BOOKING_STATUSES } from '@/utils/booking/bookingStatus'

import { addDays, type PlanningBooking } from './planningLayout'

export type PlanningScopeVariables = {
  scope: BookingScope
  circleSlugs?: (string | null)[] | null
  slug?: string
}

/**
 * The bookings of a range of days, for the planning, the calendar and the agenda. Returned
 * bookings stay, for the record of what went out. While a new range loads, the previous one
 * stays on screen: moving along the days never blanks the view.
 */
export function usePlanningBookings(
  scopeVariables: PlanningScopeVariables,
  from: Date,
  days: number
) {
  const { data, previousData, loading, error } = useQuery(
    MyBookingsPlanningDocument,
    {
      variables: {
        ...scopeVariables,
        statuses: [...ACTIVE_BOOKING_STATUSES, 'returned'],
        windowStart: from.toISOString(),
        windowEnd: addDays(from, days).toISOString(),
      },
      fetchPolicy: 'cache-and-network',
    }
  )
  const shown = data ?? previousData
  const bookings: PlanningBooking[] =
    shown?.materialBookings?.edges
      ?.map((edge) => edge?.node)
      .filter((node): node is NonNullable<typeof node> => Boolean(node)) ?? []

  return {
    bookings,
    truncated: (shown?.materialBookings?.totalCount ?? 0) > bookings.length,
    /** Nothing to show yet: the very first load. */
    initialLoading: loading && !shown,
    /** A newer range is on its way, the previous one still on screen. */
    refreshing: loading && Boolean(shown),
    error,
  }
}
