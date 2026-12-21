/** Statuses that still need attention from the owner or the borrower. */
export const ACTIVE_BOOKING_STATUSES = [
  'pending',
  'counter_proposal',
  'confirmed',
] as const satisfies readonly string[]

/** Statuses that end a booking: no further transition is expected. */
export const FINISHED_BOOKING_STATUSES = [
  'returned',
  'canceled',
  'rejected',
  'closed',
] as const satisfies readonly string[]

const STATUS_PALETTES: Record<string, string> = {
  estimating: 'gray',
  pending: 'orange',
  counter_proposal: 'purple',
  confirmed: 'green',
  returned: 'blue',
  closed: 'gray',
  canceled: 'red',
  rejected: 'red',
}

/** Chakra color palette of a booking status. */
export function bookingStatusPalette(status: string): string {
  return STATUS_PALETTES[status] ?? 'gray'
}

export function isFinishedBookingStatus(status: string): boolean {
  return (FINISHED_BOOKING_STATUSES as readonly string[]).includes(status)
}
