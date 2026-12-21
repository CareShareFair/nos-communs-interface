/** The active occurrence of a recurring booking, carrying its own dates and handover state. */
export type FocusableOccurrence = {
  id?: string | null
  position?: number | null
  startDate: string
  endDate: string
  status?: string | null
  pickedUpAt?: string | null
  returnedAt?: string | null
}

export type FocusableBooking = {
  startDate: string
  endDate: string
  pickedUpAt?: string | null
  currentOccurrence?: FocusableOccurrence | null
}

/**
 * Resolves the dates and handover state that matter right now for a booking: its current open
 * occurrence for a recurring series, or the booking itself for a one-off reservation.
 */
export function bookingFocus<T extends FocusableBooking>(
  booking: T
): {
  startDate: string
  endDate: string
  pickedUpAt: string | null | undefined
  occurrence: FocusableOccurrence | null
} {
  const occurrence = booking.currentOccurrence ?? null
  if (occurrence) {
    return {
      startDate: occurrence.startDate,
      endDate: occurrence.endDate,
      pickedUpAt: occurrence.pickedUpAt,
      occurrence,
    }
  }
  return {
    startDate: booking.startDate,
    endDate: booking.endDate,
    pickedUpAt: booking.pickedUpAt,
    occurrence: null,
  }
}
