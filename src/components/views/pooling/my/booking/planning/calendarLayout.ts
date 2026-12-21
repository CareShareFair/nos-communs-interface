import {
  addDays,
  dayIndex,
  expandBookingSlots,
  type PlanningBooking,
  type PlanningOccurrence,
  weekStart,
} from './planningLayout'

/** What the calendar shows on a day: pickups and returns, or every booking running. */
export type CalendarMode = 'events' | 'span'

export type CalendarEvent = {
  booking: PlanningBooking
  occurrence?: PlanningOccurrence
  /** For the "events" mode: the material leaves, or comes back, that day. */
  kind: 'pickup' | 'return' | 'running'
}

export type CalendarDay = {
  date: Date
  inMonth: boolean
  events: CalendarEvent[]
}

/** The weeks (Monday first) covering a month: the first and the count of days to fetch. */
export function monthGrid(year: number, month: number) {
  const first = new Date(year, month, 1)
  const start = weekStart(first)
  const last = new Date(year, month + 1, 0)
  const weeks = Math.ceil((dayIndex(start, last) + 1) / 7)
  return { start, days: weeks * 7 }
}

/**
 * Lays the bookings (or active occurrences) out on the days of a month grid. A day booking ends
 * at 00:00 of its last day, which still counts: its return is on that day.
 */
export function buildCalendar(
  bookings: PlanningBooking[],
  year: number,
  month: number,
  mode: CalendarMode
): CalendarDay[] {
  const { start, days } = monthGrid(year, month)
  const slots = expandBookingSlots(bookings)

  return Array.from({ length: days }, (_, i) => {
    const date = addDays(start, i)
    const events: CalendarEvent[] = []
    for (const slot of slots) {
      const from = dayIndex(date, new Date(slot.startDate))
      const to = dayIndex(date, new Date(slot.endDate))
      if (mode === 'events') {
        if (from === 0)
          events.push({
            booking: slot.booking,
            occurrence: slot.occurrence,
            kind: 'pickup',
          })
        if (to === 0)
          events.push({
            booking: slot.booking,
            occurrence: slot.occurrence,
            kind: 'return',
          })
      } else if (from <= 0 && to >= 0) {
        events.push({
          booking: slot.booking,
          occurrence: slot.occurrence,
          kind: 'running',
        })
      }
    }
    return { date, inMonth: date.getMonth() === month, events }
  })
}
