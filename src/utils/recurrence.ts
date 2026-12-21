export type WeekdayName =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday'

export interface RecurrenceConfig {
  intervalUnit: 'week' | 'month'
  intervalValue: number
  weekdays: WeekdayName[]
  monthlyMode: 'same_date' | 'nth_weekday'
  endMode: 'until' | 'count'
  until: string | null
  occurrenceCount: number
}

export const defaultRecurrenceConfig: RecurrenceConfig = {
  intervalUnit: 'week',
  intervalValue: 1,
  weekdays: [],
  monthlyMode: 'same_date',
  endMode: 'count',
  until: null,
  occurrenceCount: 4,
}

// ISO Mon=1..Sun=7 mapped to index 0..6
export const ISO_TO_WEEKDAY: WeekdayName[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
]

export const WEEKDAY_NAME_TO_ISO: Record<WeekdayName, number> = {
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
  sunday: 7,
}

function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('T')[0].split('-').map(Number)
  return new Date(year, month - 1, day)
}

function getIsoWeekday(date: Date): number {
  const js = date.getDay()
  return js === 0 ? 7 : js
}

function findNthWeekdayOfMonth(
  year: number,
  monthIndex: number,
  isoDow: number,
  position: number
): Date {
  const normalized = new Date(year, monthIndex, 1)
  const y = normalized.getFullYear()
  const m = normalized.getMonth()

  if (position === -1) {
    const lastDay = new Date(y, m + 1, 0)
    while (getIsoWeekday(lastDay) !== isoDow) {
      lastDay.setDate(lastDay.getDate() - 1)
    }
    return lastDay
  }

  const cursor = new Date(y, m, 1)
  while (getIsoWeekday(cursor) !== isoDow) {
    cursor.setDate(cursor.getDate() + 1)
  }
  cursor.setDate(cursor.getDate() + (position - 1) * 7)
  if (cursor.getMonth() !== m) {
    cursor.setDate(cursor.getDate() - 7)
  }
  return cursor
}

function advanceByRule(
  date: Date,
  intervalUnit: string,
  intervalValue: number,
  rule: Record<string, unknown>
): Date {
  if (intervalUnit === 'day') {
    const d = new Date(date)
    d.setDate(d.getDate() + intervalValue)
    return d
  }
  if (intervalUnit === 'week') {
    const d = new Date(date)
    d.setDate(d.getDate() + intervalValue * 7)
    return d
  }
  if (intervalUnit === 'month') {
    const monthlyMode = rule.monthlyMode as string
    if (monthlyMode === 'nth_weekday') {
      const pos =
        typeof rule.nthWeekdayPosition === 'number'
          ? rule.nthWeekdayPosition
          : 1
      const isoDow =
        typeof rule.nthWeekdayDay === 'number' ? rule.nthWeekdayDay : 1
      return findNthWeekdayOfMonth(
        date.getFullYear(),
        date.getMonth() + intervalValue,
        isoDow,
        pos
      )
    }
    const d = new Date(date)
    d.setMonth(d.getMonth() + intervalValue)
    return d
  }
  return new Date(date)
}

/**
 * Returns the total number of occurrences for a recurring booking,
 * or null if the rule is absent / cannot be computed.
 * Mirrors the backend RecurrenceOccurrenceGenerator logic.
 */
export function countRecurrenceOccurrences(
  recurrenceRule: unknown,
  startDate: string | null | undefined
): number | null {
  if (!recurrenceRule || typeof recurrenceRule !== 'object') return null

  const rule = recurrenceRule as Record<string, unknown>
  const intervalUnit =
    typeof rule.intervalUnit === 'string' ? rule.intervalUnit : null
  const intervalValue =
    typeof rule.intervalValue === 'number' ? rule.intervalValue : 1
  const weekdays: string[] = Array.isArray(rule.weekdays)
    ? (rule.weekdays as string[])
    : []
  const until = typeof rule.until === 'string' ? rule.until : null
  const storedCount =
    typeof rule.occurrenceCount === 'number' ? rule.occurrenceCount : null

  if (!intervalUnit) return null

  const isMultiWeekday = intervalUnit === 'week' && weekdays.length > 1

  if (storedCount != null) {
    return isMultiWeekday ? storedCount * weekdays.length : storedCount
  }

  if (!until || !startDate) return null

  const MAX = 365
  const untilDate = parseLocalDate(until)

  if (isMultiWeekday) {
    const anchor = parseLocalDate(startDate)
    const anchorIso = getIsoWeekday(anchor)
    const weekdayIsos = weekdays
      .map((w) => WEEKDAY_NAME_TO_ISO[w as WeekdayName] ?? 1)
      .sort((a, b) => a - b)

    let count = 0
    for (let cycle = 0; cycle <= MAX; cycle++) {
      const windowStart = new Date(anchor)
      windowStart.setDate(windowStart.getDate() + cycle * intervalValue * 7)
      let anyInWindow = false
      for (const isoDow of weekdayIsos) {
        const daysOffset = (isoDow - anchorIso + 7) % 7
        const occ = new Date(windowStart)
        occ.setDate(occ.getDate() + daysOffset)
        if (occ <= untilDate) {
          count++
          anyInWindow = true
        }
      }
      if (!anyInWindow) break
    }
    return count
  }

  let current = parseLocalDate(startDate)
  let count = 0
  while (current <= untilDate && count < MAX) {
    count++
    current = advanceByRule(current, intervalUnit, intervalValue, rule)
  }
  return count
}

/**
 * Computes the ordinal position (-1 = last, 1..4 = nth) and ISO weekday (1=Mon..7=Sun)
 * of the weekday in its month for the given date string.
 */
export function computeNthWeekday(dateStr: string): {
  position: number
  isoDow: number
} {
  const [year, month, day] = dateStr.split('T')[0].split('-').map(Number)
  const date = new Date(year, month - 1, day)
  const jsDay = date.getDay()
  const isoDow = jsDay === 0 ? 7 : jsDay
  const daysInMonth = new Date(year, month, 0).getDate()
  const nth = Math.ceil(day / 7)
  return { position: day + 7 > daysInMonth ? -1 : nth, isoDow }
}

function weekdayNameFromDate(dateStr: string): WeekdayName {
  const [year, month, day] = dateStr.split('T')[0].split('-').map(Number)
  const jsDay = new Date(year, month - 1, day).getDay()
  return ISO_TO_WEEKDAY[jsDay === 0 ? 6 : jsDay - 1]
}

export function getWeekdaysCoveredByPeriod(
  startDate: string,
  endDate: string | null | undefined
): WeekdayName[] {
  const [sy, sm, sd] = startDate.split('T')[0].split('-').map(Number)
  const start = new Date(sy, sm - 1, sd)

  if (!endDate) return [weekdayNameFromDate(startDate)]

  const [ey, em, ed] = endDate.split('T')[0].split('-').map(Number)
  const end = new Date(ey, em - 1, ed)

  const seen = new Set<WeekdayName>()
  const cursor = new Date(start)
  // Cap to 7 days to avoid infinite loop on bad data
  let limit = 7
  while (cursor <= end && limit-- > 0) {
    const jsDay = cursor.getDay()
    seen.add(ISO_TO_WEEKDAY[jsDay === 0 ? 6 : jsDay - 1])
    cursor.setDate(cursor.getDate() + 1)
  }

  return ISO_TO_WEEKDAY.filter((d) => seen.has(d))
}
