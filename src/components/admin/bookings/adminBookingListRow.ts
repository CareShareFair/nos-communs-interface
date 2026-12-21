import type { AdminBookingsList_BookingFragment } from '@/graphql/api/generated'

/** A row of the bookings list: the booking as `adminMaterialBookings(spec:)` serves it. */
export type AdminBookingListRow = AdminBookingsList_BookingFragment

/** The statuses of a booking, in the order of its life (the server's `STATUSES`). */
export const BOOKING_STATUSES = [
  'estimating',
  'pending',
  'counter_proposal',
  'confirmed',
  'returned',
  'closed',
  'canceled',
  'rejected',
] as const

/** Dates of the admin are read in the app's timezone, whatever the browser's. */
export const BOOKING_TIMEZONE = 'Europe/Paris'

const dateFormat = new Intl.DateTimeFormat('fr-FR', {
  timeZone: BOOKING_TIMEZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})
const dateTimeFormat = new Intl.DateTimeFormat('fr-FR', {
  timeZone: BOOKING_TIMEZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** « 26/11/2026 » in Europe/Paris; « — » without a date. */
export function formatParisDate(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : dateFormat.format(date)
}

/** « 26/11/2026 14:30 » in Europe/Paris; « — » without a date. */
export function formatParisDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : dateTimeFormat.format(date)
}

/** A price stored in cents, in euros (« 12,50 € »); « — » without one. */
export function formatCents(
  cents: number | null | undefined,
  locale = 'fr-FR'
): string {
  if (cents === null || cents === undefined) return '—'
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR',
  }).format(cents / 100)
}

/** The borrower's name as the list's `borrowerName` reads it: first and last name. */
export function borrowerNameOf(row: AdminBookingListRow): string | undefined {
  const user = row.user
  if (!user) return undefined
  const name = [user.firstname, user.lastname].filter(Boolean).join(' ').trim()
  return name || user.fullname || undefined
}
