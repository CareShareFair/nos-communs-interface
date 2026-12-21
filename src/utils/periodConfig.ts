import {
  addDays,
  addMonths,
  addYears,
  differenceInMonths,
  differenceInYears,
  endOfDay,
  getDay,
  startOfDay,
  startOfWeek,
} from 'date-fns'

import { DurationUnit } from '@/components/molecules/Form/Pooling/Material/types'
import {
  RentalPeriodType,
  WeekendMode,
  WeekMode,
} from '@/graphql/api/generated'

export type MaterialRentalPeriodData = {
  id?: string
  enabled: boolean
  periodType: RentalPeriodType
  priceInCents?: number | null
  priceInEuros?: number | null
  weekMode?: WeekMode | null
  weekendMode?: WeekendMode | null
}

/**
 * Convert price from euros to cents
 */
export const eurosToCents = (euros: number): number => {
  return Math.round(euros * 100)
}

/**
 * Convert price from cents to euros
 */
export const centsToEuros = (cents: number): number => {
  return cents / 100
}

/**
 * Get enabled period types from rental periods
 */
export const getEnabledPeriodTypes = (
  rentalPeriods: MaterialRentalPeriodData[]
): RentalPeriodType[] => {
  return rentalPeriods
    .filter((period) => period.enabled)
    .map((period) => period.periodType)
}

/**
 * Get rental period by type
 */
export const getRentalPeriodByType = (
  rentalPeriods: MaterialRentalPeriodData[],
  periodType: RentalPeriodType
): MaterialRentalPeriodData | undefined => {
  return rentalPeriods.find(
    (period) => period.periodType === periodType && period.enabled
  )
}

/**
 * Check if a period type is enabled
 */
export const isPeriodEnabled = (
  rentalPeriods: MaterialRentalPeriodData[],
  periodType: RentalPeriodType
): boolean => {
  return rentalPeriods.some(
    (period) => period.periodType === periodType && period.enabled
  )
}

/**
 * Get the next weekend (Saturday and Sunday)
 */
export const getNextWeekend = (): {
  start: Date
  end: Date
} => {
  const today = new Date()
  const dayOfWeek = getDay(today) // 0 = Sunday, 6 = Saturday

  let daysUntilSaturday = 6 - dayOfWeek
  if (dayOfWeek === 0) {
    // If today is Sunday, next weekend starts next Saturday
    daysUntilSaturday = 6
  } else if (dayOfWeek === 6) {
    // If today is Saturday, use this weekend
    daysUntilSaturday = 0
  }

  const saturday = startOfDay(addDays(today, daysUntilSaturday))
  const sunday = endOfDay(addDays(saturday, 1))

  return { start: saturday, end: sunday }
}

/**
 * Get the current week range
 */
export const getCurrentWeek = (
  weekMode: WeekMode
): { start: Date; end: Date } => {
  const start = startOfWeek(new Date(), { weekStartsOn: 1 }) // Monday

  const end =
    weekMode === WeekMode.MonFri
      ? endOfDay(addDays(start, 4)) // Friday
      : endOfDay(addDays(start, 6)) // Sunday

  return { start, end }
}

/**
 * Get week range from any date
 */
export const getWeekFromDate = (
  date: Date,
  weekMode: WeekMode
): { start: Date; end: Date } => {
  const start = startOfWeek(date, { weekStartsOn: 1 }) // Monday

  const end =
    weekMode === WeekMode.MonFri
      ? endOfDay(addDays(start, 4)) // Friday
      : endOfDay(addDays(start, 6)) // Sunday

  return { start, end }
}

/**
 * Check if a date is a weekend day (Saturday or Sunday)
 */
export const isWeekendDay = (date: Date): boolean => {
  const dayOfWeek = getDay(date)
  return dayOfWeek === 0 || dayOfWeek === 6
}

/**
 * Check if a date range is a complete weekend
 */
export const isCompleteWeekend = (start: Date, end: Date): boolean => {
  const startDay = getDay(start)
  const endDay = getDay(end)
  const daysDiff = Math.trunc((end.getTime() - start.getTime()) / 86_400_000)

  return (
    startDay === 6 && // Saturday
    endDay === 0 && // Sunday
    daysDiff === 1
  )
}

/**
 * Validate duration according to min/max rules
 */
/**
 * Calendar-accurate fractional difference in a unit (month or year): whole
 * calendar units plus the leftover time scaled by the length of the unit that
 * follows. Reproduces moment's `diff(start, end, unit, true)`, so a full
 * calendar month/year is exactly 1.0 regardless of its day count. Assumes
 * `end >= start` (callers guard this).
 */
function fractionalCalendarDiff(
  start: Date,
  end: Date,
  add: (date: Date, amount: number) => Date,
  diff: (later: Date, earlier: Date) => number
): number {
  const whole = diff(end, start)
  const anchor = add(start, whole)
  const unitMs = add(anchor, 1).getTime() - anchor.getTime()
  if (unitMs <= 0) return whole
  return whole + (end.getTime() - anchor.getTime()) / unitMs
}

export const validateDuration = (
  startDate: Date,
  endDate: Date,
  periodType: RentalPeriodType,
  minDuration?: number | null,
  maxDuration?: number | null
): { valid: boolean; error?: string } => {
  if (!startDate || !endDate || endDate.getTime() < startDate.getTime()) {
    return { valid: false, error: 'Invalid date range' }
  }

  // Sub-month durations use the raw millisecond delta. Month and year use a
  // calendar-accurate fractional diff so a full calendar month/year is exactly
  // 1.0 regardless of its day count (a 31-day month was 1.033 under the old
  // 30-day approximation, wrongly rejecting a valid 1-month booking).
  const ms = endDate.getTime() - startDate.getTime()
  let duration: number
  switch (periodType) {
    case RentalPeriodType.Hour:
      duration = ms / 3_600_000
      break
    case RentalPeriodType.HalfDay:
    case RentalPeriodType.Day:
    case RentalPeriodType.Weekend:
    case RentalPeriodType.Week:
      duration = ms / 86_400_000
      break
    case RentalPeriodType.Month:
      duration = fractionalCalendarDiff(
        startDate,
        endDate,
        addMonths,
        differenceInMonths
      )
      break
    case RentalPeriodType.Year:
      duration = fractionalCalendarDiff(
        startDate,
        endDate,
        addYears,
        differenceInYears
      )
      break
    default:
      duration = ms / 86_400_000
  }

  if (
    minDuration !== null &&
    minDuration !== undefined &&
    duration < minDuration
  ) {
    return {
      valid: false,
      error: `Duration must be at least ${minDuration}`,
    }
  }

  if (
    maxDuration !== null &&
    maxDuration !== undefined &&
    duration > maxDuration
  ) {
    return {
      valid: false,
      error: `Duration must be at most ${maxDuration}`,
    }
  }

  return { valid: true }
}

/**
 * Get period type label key for translation
 */
export const getPeriodTypeLabelKey = (periodType: RentalPeriodType): string => {
  const keyMap: Record<RentalPeriodType, string> = {
    [RentalPeriodType.Hour]: 'pooling.material.periodConfig.periods.hour',
    [RentalPeriodType.HalfDay]: 'pooling.material.periodConfig.periods.halfDay',
    [RentalPeriodType.Day]: 'pooling.material.periodConfig.periods.day',
    [RentalPeriodType.Weekend]: 'pooling.material.periodConfig.periods.weekend',
    [RentalPeriodType.Week]: 'pooling.material.periodConfig.periods.week',
    [RentalPeriodType.Month]: 'pooling.material.periodConfig.periods.month',
    [RentalPeriodType.Year]: 'pooling.material.periodConfig.periods.year',
  }
  return keyMap[periodType] || periodType
}

// ============================================
// Duration Conversion Utilities
// ============================================

/**
 * Conversion factors to hours (base unit for calculations)
 */
const HOURS_PER_UNIT: Record<DurationUnit, number> = {
  HOUR: 1,
  DAY: 24,
  MONTH: 24 * 30, // Approximation: 30 days per month
  YEAR: 24 * 365, // Approximation: 365 days per year
}

/**
 * Convert a duration from one unit to hours
 */
export const durationToHours = (value: number, unit: DurationUnit): number => {
  return value * HOURS_PER_UNIT[unit]
}

/**
 * Convert hours to a specific unit
 */
export const hoursToDuration = (hours: number, unit: DurationUnit): number => {
  return hours / HOURS_PER_UNIT[unit]
}

/**
 * Convert duration from one unit to another
 */
export const convertDuration = (
  value: number,
  fromUnit: DurationUnit,
  toUnit: DurationUnit
): number => {
  if (fromUnit === toUnit) return value
  const hours = durationToHours(value, fromUnit)
  return hoursToDuration(hours, toUnit)
}

/**
 * Get the duration in hours between two dates
 */
export const getDateRangeDurationInHours = (
  startDate: Date,
  endDate: Date
): number => {
  return (endDate.getTime() - startDate.getTime()) / 3_600_000
}

/**
 * Get the duration between two dates in a specific unit
 */
export const getDateRangeDuration = (
  startDate: Date,
  endDate: Date,
  unit: DurationUnit
): number => {
  const hours = getDateRangeDurationInHours(startDate, endDate)
  return hoursToDuration(hours, unit)
}

/**
 * Validate duration with unit support
 */
export interface DurationValidationConfig {
  minDuration?: number | null
  minDurationUnit?: DurationUnit | null
  maxDuration?: number | null
  maxDurationUnit?: DurationUnit | null
}

export interface DurationValidationResult {
  valid: boolean
  error?: string
  durationInHours?: number
  minInHours?: number
  maxInHours?: number
}

/**
 * Enhanced duration validation with unit conversion
 */
export const validateDurationWithUnits = (
  startDate: Date,
  endDate: Date,
  config: DurationValidationConfig
): DurationValidationResult => {
  if (!startDate || !endDate || endDate.getTime() < startDate.getTime()) {
    return { valid: false, error: 'Invalid date range' }
  }

  const durationInHours = getDateRangeDurationInHours(startDate, endDate)

  // Calculate min/max in hours for comparison
  const minInHours =
    config.minDuration && config.minDurationUnit
      ? durationToHours(config.minDuration, config.minDurationUnit)
      : null

  const maxInHours =
    config.maxDuration && config.maxDurationUnit
      ? durationToHours(config.maxDuration, config.maxDurationUnit)
      : null

  // Validate minimum
  if (minInHours !== null && durationInHours < minInHours) {
    return {
      valid: false,
      error: `durationTooShort`,
      durationInHours,
      minInHours,
      maxInHours: maxInHours ?? undefined,
    }
  }

  // Validate maximum
  if (maxInHours !== null && durationInHours > maxInHours) {
    return {
      valid: false,
      error: `durationTooLong`,
      durationInHours,
      minInHours: minInHours ?? undefined,
      maxInHours,
    }
  }

  return {
    valid: true,
    durationInHours,
    minInHours: minInHours ?? undefined,
    maxInHours: maxInHours ?? undefined,
  }
}

/**
 * Format duration for display
 */
export const formatDuration = (
  value: number,
  unit: DurationUnit,
  t: (key: string, options?: any) => string
): string => {
  const unitLabels: Record<DurationUnit, { singular: string; plural: string }> =
    {
      HOUR: { singular: 'heure', plural: 'heures' },
      DAY: { singular: 'jour', plural: 'jours' },
      MONTH: { singular: 'mois', plural: 'mois' },
      YEAR: { singular: 'année', plural: 'années' },
    }

  const label =
    value === 1 ? unitLabels[unit].singular : unitLabels[unit].plural
  return `${value} ${label}`
}

/**
 * Calculate booking price based on duration and period prices
 */
export interface PeriodPrice {
  periodType: RentalPeriodType
  priceInCents: number
  enabled: boolean
}

export const calculateBookingPrice = (
  startDate: Date,
  endDate: Date,
  periodPrices: PeriodPrice[],
  preferredPeriodType?: RentalPeriodType
): {
  priceInCents: number
  periodType: RentalPeriodType
  quantity: number
} | null => {
  const enabledPrices = periodPrices.filter(
    (p) => p.enabled && p.priceInCents > 0
  )

  if (enabledPrices.length === 0) {
    return null
  }

  const durationInHours = getDateRangeDurationInHours(startDate, endDate)
  const durationInDays = durationInHours / 24

  // Try to use preferred period type if available
  if (preferredPeriodType) {
    const preferredPrice = enabledPrices.find(
      (p) => p.periodType === preferredPeriodType
    )
    if (preferredPrice) {
      const quantity = calculateQuantityForPeriod(
        durationInDays,
        preferredPeriodType
      )
      return {
        priceInCents: preferredPrice.priceInCents * quantity,
        periodType: preferredPeriodType,
        quantity,
      }
    }
  }

  // Find the best period type based on duration
  // Priority: exact matches, then closest approximation
  const dayPrice = enabledPrices.find(
    (p) => p.periodType === RentalPeriodType.Day
  )
  if (dayPrice && durationInDays >= 1) {
    const quantity = Math.ceil(durationInDays)
    return {
      priceInCents: dayPrice.priceInCents * quantity,
      periodType: RentalPeriodType.Day,
      quantity,
    }
  }

  const hourPrice = enabledPrices.find(
    (p) => p.periodType === RentalPeriodType.Hour
  )
  if (hourPrice) {
    const quantity = Math.ceil(durationInHours)
    return {
      priceInCents: hourPrice.priceInCents * quantity,
      periodType: RentalPeriodType.Hour,
      quantity,
    }
  }

  // Fallback to first enabled price
  const firstPrice = enabledPrices[0]
  const quantity = calculateQuantityForPeriod(
    durationInDays,
    firstPrice.periodType
  )
  return {
    priceInCents: firstPrice.priceInCents * quantity,
    periodType: firstPrice.periodType,
    quantity,
  }
}

/**
 * Calculate quantity of periods based on duration
 */
const calculateQuantityForPeriod = (
  durationInDays: number,
  periodType: RentalPeriodType
): number => {
  switch (periodType) {
    case RentalPeriodType.Hour:
      return Math.ceil(durationInDays * 24)
    case RentalPeriodType.HalfDay:
      return Math.ceil(durationInDays * 2)
    case RentalPeriodType.Day:
      return Math.ceil(durationInDays)
    case RentalPeriodType.Weekend:
      return Math.ceil(durationInDays / 2) // Each weekend is ~2 days
    case RentalPeriodType.Week:
      return Math.ceil(durationInDays / 7)
    case RentalPeriodType.Month:
      return Math.ceil(durationInDays / 30)
    case RentalPeriodType.Year:
      return Math.ceil(durationInDays / 365)
    default:
      return Math.ceil(durationInDays)
  }
}

/**
 * Check if a duration is within allowed range
 */
export const isDurationWithinRange = (
  startDate: Date,
  endDate: Date,
  minDuration?: number | null,
  minDurationUnit?: DurationUnit | null,
  maxDuration?: number | null,
  maxDurationUnit?: DurationUnit | null
): boolean => {
  const result = validateDurationWithUnits(startDate, endDate, {
    minDuration,
    minDurationUnit,
    maxDuration,
    maxDurationUnit,
  })
  return result.valid
}
