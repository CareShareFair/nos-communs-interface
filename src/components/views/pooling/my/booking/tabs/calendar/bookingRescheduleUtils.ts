import {
  defaultRecurrenceConfig,
  RecurrenceConfig,
} from '@/components/molecules/Form/Pooling/Material/Booking/AvailabilityPlanning/RecurrenceFields'
import { RescheduleMaterialBookingInput } from '@/graphql/api/generated'

export function apiRuleToRescheduleState(
  rule: Record<string, unknown> | null | undefined
): {
  isRecurring: boolean
  config: RecurrenceConfig
  firstOccurrenceEnd: string | null
} {
  if (!rule || typeof rule !== 'object') {
    return {
      isRecurring: false,
      config: defaultRecurrenceConfig,
      firstOccurrenceEnd: null,
    }
  }
  const config: RecurrenceConfig = {
    intervalUnit:
      (rule.intervalUnit as RecurrenceConfig['intervalUnit']) ?? 'week',
    intervalValue:
      typeof rule.intervalValue === 'number' ? rule.intervalValue : 1,
    weekdays: Array.isArray(rule.weekdays)
      ? (rule.weekdays as RecurrenceConfig['weekdays'])
      : [],
    monthlyMode:
      (rule.monthlyMode as RecurrenceConfig['monthlyMode']) ?? 'same_date',
    endMode: rule.until ? 'until' : 'count',
    until: typeof rule.until === 'string' ? rule.until : null,
    occurrenceCount:
      typeof rule.occurrenceCount === 'number' ? rule.occurrenceCount : 4,
  }
  const firstOccurrenceEnd =
    typeof rule.firstOccurrenceEndDate === 'string'
      ? rule.firstOccurrenceEndDate
      : null
  return { isRecurring: true, config, firstOccurrenceEnd }
}

export function configToRecurrenceInput(
  config: RecurrenceConfig
): Partial<RescheduleMaterialBookingInput> {
  const args: Partial<RescheduleMaterialBookingInput> = {
    recurrenceIntervalUnit: config.intervalUnit,
    recurrenceIntervalValue: config.intervalValue,
  }
  if (config.intervalUnit === 'month') {
    args.recurrenceMonthlyMode = config.monthlyMode
  }
  if (config.intervalUnit === 'week' && config.weekdays.length > 0) {
    args.recurrenceWeekdays = config.weekdays
  }
  if (config.endMode === 'until' && config.until) {
    args.until = config.until
  } else {
    args.occurrenceCount = config.occurrenceCount
  }
  return args
}

export function toDateString(dateStr: string): string {
  return dateStr.split('T')[0]
}

export function extractTimePart(
  dateStr: string | null | undefined
): string | null {
  if (!dateStr) return null
  const timePart = dateStr.includes('T') ? dateStr.split('T')[1] : null
  if (!timePart) return null
  const [h, m] = timePart.split(':')
  if (!h || !m) return null
  if (h === '00' && m === '00') return null
  return `${h.padStart(2, '0')}:00`
}

export function buildIsoDate(date: string, time: string | null): string {
  if (!time) return date
  return `${date}T${time}:00`
}

export const pad = (n: number) => String(n).padStart(2, '0')

/**
 * Decide which end date to store when the SmartCalendar reports a selection change.
 *
 * The SmartCalendar is always a range picker internally: it only completes a range
 * on the second click while its `endDate` prop is still null. So in day mode we must
 * keep the raw `end` (null after the first click), otherwise the calendar sees a
 * complete selection and restarts it — the user can never pick more than one day.
 *
 * - 'single' (hour mode): the booking is a single day, so end = start.
 * - recurring: the calendar receives null dates and never completes the range itself;
 *   a single click only provides start, so collapse to a single day right away.
 * - 'range' day mode: keep the raw end so the second click completes the range.
 */
export function resolveDraftEndDate(
  selectionMode: 'single' | 'range',
  isRecurring: boolean,
  start: string,
  end: string | null
): string | null {
  if (selectionMode === 'single' || isRecurring) return start
  return end
}
