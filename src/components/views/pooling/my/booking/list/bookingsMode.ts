/** How "Mes réservations" shows the bookings. */
export const BOOKINGS_MODES = ['list', 'planning', 'calendar'] as const

export type BookingsMode = (typeof BOOKINGS_MODES)[number]

export function isBookingsMode(value: unknown): value is BookingsMode {
  return (BOOKINGS_MODES as readonly unknown[]).includes(value)
}
