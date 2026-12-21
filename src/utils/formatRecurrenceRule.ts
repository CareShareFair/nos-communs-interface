import { format } from 'date-fns'
import type { TFunction } from 'i18next'

import { dateFnsLocaleByAppLocale, formatTimeLabel } from '@/utils/date'
import {
  computeNthWeekday,
  type RecurrenceConfig,
  WEEKDAY_NAME_TO_ISO,
} from '@/utils/recurrence'

interface RecurrenceRule {
  intervalUnit: string
  intervalValue: number
  weekdays?: string[]
  monthlyMode?: string
  nthWeekdayPosition?: number
  nthWeekdayDay?: number
}

/** Joins an array of labels with commas and a translated conjunction before the last item. */
function formatList(items: string[], t: TFunction): string {
  if (items.length === 1) return items[0]
  const last = items[items.length - 1]
  const rest = items.slice(0, -1)
  return (
    rest.join(', ') +
    ` ${t('pooling.booking.recurrence.format.listConjunction')} ` +
    last
  )
}

/** Returns a translated ordinal string for a weekday position (1–4 or -1 for "last"). */
function getOrdinal(pos: number, t: TFunction): string {
  if (pos === 1) return t('pooling.booking.recurrence.format.ordinal_1')
  if (pos === 2) return t('pooling.booking.recurrence.format.ordinal_2')
  if (pos === 3) return t('pooling.booking.recurrence.format.ordinal_3')
  if (pos === 4) return t('pooling.booking.recurrence.format.ordinal_4')
  if (pos === -1) return t('pooling.booking.recurrence.format.ordinal_last')
  return String(pos)
}

/** Converts a raw recurrence rule object into a short human-readable frequency string (e.g. "every Monday", "every 2 weeks on Tuesday"). */
export function formatRecurrenceRule(
  rule: Record<string, unknown> | null | undefined,
  startDate: string | null | undefined,
  locale: string,
  t: TFunction
): string | null {
  if (!rule) return null

  const typed = rule as unknown as RecurrenceRule
  const dateLocale = dateFnsLocaleByAppLocale(locale)
  const n = typed.intervalValue ?? 1
  const unit = typed.intervalUnit

  if (unit === 'week') {
    const weekdays: string[] = Array.isArray(typed.weekdays)
      ? typed.weekdays
      : []

    if (weekdays.length > 0) {
      const dayLabels = weekdays.map((name) => {
        const d = weekdayNameToDate(name)
        return format(d, 'EEEE', { locale: dateLocale })
      })
      const joined = formatList(dayLabels, t)
      if (n === 1)
        return t('pooling.booking.recurrence.format.everyWeekdayList', {
          days: joined,
        })
      return t('pooling.booking.recurrence.format.everyNWeeksWeekdayList', {
        count: n,
        days: joined,
      })
    }

    const weekdayLabel = startDate
      ? format(parseLocalDate(startDate), 'EEEE', { locale: dateLocale })
      : null
    if (n === 1 && weekdayLabel)
      return t('pooling.booking.recurrence.format.everyWeekday', {
        day: weekdayLabel,
      })
    if (n === 1) return t('pooling.booking.recurrence.format.everyWeek')
    return t('pooling.booking.recurrence.format.everyNWeeks', { count: n })
  }

  if (unit === 'month') {
    if (
      typed.monthlyMode === 'nth_weekday' &&
      typed.nthWeekdayPosition !== undefined &&
      typed.nthWeekdayDay !== undefined
    ) {
      const ord = getOrdinal(typed.nthWeekdayPosition, t)
      const dayDate = isoWeekdayToDate(typed.nthWeekdayDay)
      const dayLabel = format(dayDate, 'EEEE', { locale: dateLocale })
      return t('pooling.booking.recurrence.format.nthWeekdayOfMonth', {
        ordinal: ord,
        day: dayLabel,
      })
    }
    if (startDate) {
      const day = parseInt(startDate.split('T')[0].split('-')[2], 10)
      return t('pooling.booking.recurrence.format.sameDayOfMonth', { day })
    }
    return t('pooling.booking.recurrence.format.everyMonth')
  }

  return null
}

/** Builds the full recurrence sentence shown in the UI, combining frequency, start date, and end condition (until date or occurrence count). */
export function formatRecurrenceConfig(
  config: RecurrenceConfig,
  startDate: string | null | undefined,
  locale: string,
  t: TFunction,
  startTime?: string | null,
  endTime?: string | null
): string {
  const dateLocale = dateFnsLocaleByAppLocale(locale)

  const nthWeekday =
    config.intervalUnit === 'month' &&
    config.monthlyMode === 'nth_weekday' &&
    startDate
      ? computeNthWeekday(startDate)
      : null

  const rule: Record<string, unknown> = {
    intervalUnit: config.intervalUnit,
    intervalValue: config.intervalValue,
    weekdays: config.weekdays.length > 0 ? config.weekdays : undefined,
    monthlyMode: config.monthlyMode,
    nthWeekdayPosition: nthWeekday?.position,
    nthWeekdayDay: nthWeekday?.isoDow,
  }

  let freq =
    formatRecurrenceRule(rule, startDate, locale, t) ??
    t('pooling.booking.recurrence.format.fallback')

  if (startTime && endTime) {
    freq += ` ${t('pooling.booking.recurrence.format.timeRange', {
      startTime: formatTimeLabel(startTime),
      endTime: formatTimeLabel(endTime),
    })}`
  }

  const startDateFmt = startDate
    ? format(parseLocalDate(startDate), 'd MMM yyyy', { locale: dateLocale })
    : null

  if (config.endMode === 'until' && config.until) {
    const endDateFmt = format(parseLocalDate(config.until), 'd MMM yyyy', {
      locale: dateLocale,
    })
    return t('pooling.booking.recurrence.format.sentenceWithUntil', {
      freq,
      startDate: startDateFmt,
      endDate: endDateFmt,
    })
  }

  return t('pooling.booking.recurrence.format.sentenceWithCount', {
    freq,
    count: config.occurrenceCount,
    startDate: startDateFmt,
  })
}

/** Parses an ISO date string to a local Date, stripping time and avoiding timezone shifts. */
function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('T')[0].split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Returns a representative Date for a weekday name (e.g. "monday") so date-fns can format it as a localized day label. */
function weekdayNameToDate(name: string): Date {
  const isoDow =
    WEEKDAY_NAME_TO_ISO[
      name.toLowerCase() as keyof typeof WEEKDAY_NAME_TO_ISO
    ] ?? 1
  const monday = new Date(2024, 0, 1)
  monday.setDate(monday.getDate() + (isoDow - 1))
  return monday
}

/** Returns a representative Date for an ISO weekday number (1 = Monday … 7 = Sunday) so date-fns can format it as a localized day label. */
function isoWeekdayToDate(isoDow: number): Date {
  const monday = new Date(2024, 0, 1)
  monday.setDate(monday.getDate() + (isoDow - 1))
  return monday
}
