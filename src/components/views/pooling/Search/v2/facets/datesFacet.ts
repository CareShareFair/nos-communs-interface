import { MAX_PERIOD_DAYS } from '../results/availabilityBatch'
import type { SearchState } from '../searchParams'

/**
 * Dates of the search (`from`, `to`): what the availability of each result is computed over.
 * Pure, so the shortcuts, the bounds and the summary are tested on their own.
 */

/** A local calendar day as `YYYY-MM-DD` (not `toISOString`, which would shift it to UTC). */
export const toIsoDay = (date: Date): string =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')

/** The local midnight of a `YYYY-MM-DD` day (`new Date(day)` would read it as UTC). */
export const fromIsoDay = (day: string): Date => {
  const [year, month, date] = day.split('-').map(Number)

  return new Date(year, month - 1, date)
}

const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

const SATURDAY = 6
const SUNDAY = 0
const WEEK = 7

export type DateRange = { from: string; to: string }

type Dates = Pick<SearchState, 'from' | 'to'>

/**
 * "This weekend": the coming Saturday and Sunday — today and tomorrow on a Saturday, today
 * alone on a Sunday.
 */
export const thisWeekend = (today: Date): DateRange => {
  const day = today.getDay()
  if (day === SUNDAY) {
    return { from: toIsoDay(today), to: toIsoDay(today) }
  }
  const saturday = addDays(today, SATURDAY - day)

  return { from: toIsoDay(saturday), to: toIsoDay(addDays(saturday, 1)) }
}

/** "Next weekend": the Saturday and Sunday after this weekend. */
export const nextWeekend = (today: Date): DateRange => {
  const day = today.getDay()
  const saturday =
    day === SUNDAY
      ? addDays(today, SATURDAY)
      : addDays(today, SATURDAY - day + WEEK)

  return { from: toIsoDay(saturday), to: toIsoDay(addDays(saturday, 1)) }
}

/** "Next 7 days": today and the six days after it. */
export const nextSevenDays = (today: Date): DateRange => ({
  from: toIsoDay(today),
  to: toIsoDay(addDays(today, WEEK - 1)),
})

/** Whether the dates are exactly `range` (its shortcut then reads as pressed). */
export const sameDates = (dates: Dates, range: DateRange): boolean =>
  dates.from === range.from && dates.to === range.to

/** Whether the dates are exactly "this weekend". */
export const isThisWeekend = (dates: Dates, today: Date): boolean =>
  sameDates(dates, thisWeekend(today))

/**
 * The dates a calendar selection stands for: none clears them, a single day is the start and
 * the end, two days are the period whichever was picked first.
 */
export const rangeOf = (days: ReadonlyArray<string>): Dates => {
  if (days.length === 0) {
    return { from: null, to: null }
  }
  const sorted = [...days].sort()

  return { from: sorted[0], to: sorted[sorted.length - 1] }
}

/** Last day of the longest period the availability is told for (366 days from `from`). */
export const latestEnd = (from: string): string =>
  toIsoDay(addDays(fromIsoDay(from), MAX_PERIOD_DAYS - 1))

/** Plain spaces instead of the thin ones some ICU builds put in dates. */
const plainSpaces = (text: string) => text.replace(/[\u2009\u202f]/g, ' ')

/**
 * The dates in the words of the locale, the start and the end joined by an arrow as on the
 * chips: "9 → 10 nov." / "Nov 9 → 10", a single day "9 nov.", a period across months
 * "28 nov. → 2 déc."; empty without a date. The year is only given when it is not the current
 * one. What both ends share (the month, the year) is told once, as `Intl` does for a range.
 */
export const formatDateRange = (
  from: string | null,
  to: string | null,
  language: string,
  now: Date = new Date()
): string => {
  const start = from ?? to
  if (!start) {
    return ''
  }
  const end = to ?? start
  const thisYear = String(now.getFullYear())
  const sameYear = start.startsWith(thisYear) && end.startsWith(thisYear)
  const formatter = new Intl.DateTimeFormat(language, {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
  const parts = formatter.formatRangeToParts(fromIsoDay(start), fromIsoDay(end))
  const lastOfStart = parts.findLastIndex(
    (part) => part.source === 'startRange'
  )
  const firstOfEnd = parts.findIndex((part) => part.source === 'endRange')
  if (lastOfStart === -1 || firstOfEnd === -1) {
    // A single day.
    return plainSpaces(formatter.format(fromIsoDay(start)))
  }
  // The dash `Intl` puts between both ends becomes the arrow of the chips.
  const text = (first: number, until?: number) =>
    parts
      .slice(first, until)
      .map((part) => part.value)
      .join('')

  return plainSpaces(`${text(0, lastOfStart + 1)} → ${text(firstOfEnd)}`)
}
