import { DATA_TOUR_RECURRING_BOOKING } from '@/productTour/tourIds'

type AnchorKey = keyof typeof DATA_TOUR_RECURRING_BOOKING

export function recurringBookingDataTourSelector(key: AnchorKey): string {
  return `[data-tour="${DATA_TOUR_RECURRING_BOOKING[key]}"]`
}
