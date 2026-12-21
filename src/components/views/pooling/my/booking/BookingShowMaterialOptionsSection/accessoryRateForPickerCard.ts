import { calendarInclusiveBookingDays } from './calendarInclusiveBookingDays'

export type BookingOptionNodeForAccessoryRate = {
  materialOption?: { __typename?: string | null } | null
  flatFeeCentsSnapshot?: number | null
  accessoryBooking?: {
    periods?: ReadonlyArray<{
      unitPriceInEuros?: number | null
      periodType?: string | null
    } | null> | null
  } | null
}

export function accessoryRateForPickerCard(
  node: BookingOptionNodeForAccessoryRate,
  bookingStart: string,
  bookingEnd: string
): { euros: number; periodType: string } | null {
  if (node.materialOption?.__typename !== 'MaterialOptionAccessory') {
    return null
  }
  const periods =
    node.accessoryBooking?.periods?.filter(
      (p): p is NonNullable<typeof p> => p != null
    ) ?? []
  if (periods.length > 0) {
    const p0 = periods[0]
    const u = p0.unitPriceInEuros
    if (typeof u === 'number' && Number.isFinite(u)) {
      return { euros: u, periodType: p0.periodType || 'day' }
    }
  }
  const days = calendarInclusiveBookingDays(bookingStart, bookingEnd)
  const snap = node.flatFeeCentsSnapshot
  if (snap == null || snap <= 0 || days < 1) {
    return null
  }
  return { euros: snap / 100 / days, periodType: 'day' }
}
