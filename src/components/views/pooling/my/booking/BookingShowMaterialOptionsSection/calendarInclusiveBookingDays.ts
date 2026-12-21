import { differenceInCalendarDays, parseISO } from 'date-fns'

export function calendarInclusiveBookingDays(
  start: string,
  end: string
): number {
  const s = parseISO(start.slice(0, 10))
  const e = parseISO(end.slice(0, 10))
  return Math.max(1, differenceInCalendarDays(e, s) + 1)
}
