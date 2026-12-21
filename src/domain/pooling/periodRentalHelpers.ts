/**
 * Helpers for converting between UI period configuration
 * and backend periodRental embedded object
 */

import {
  RentalPeriodType,
  WeekendMode,
  WeekMode,
} from '@/graphql/api/generated'

// ============================================
// TYPES
// ============================================

// WeekMode (MON_FRI/MON_SUN) and WeekendMode (ALLOW_SINGLE_DAY/FULL_ONLY) are
// owned by the GraphQL schema. This module previously redefined them locally as
// CALENDAR/ROLLING, which never matched the data — `WeekMode.MonFri` was
// `undefined` at runtime for every importer of this file (notably the period
// config store), silently breaking week/weekend period logic. Re-export the
// schema enums so those imports resolve to the real values.
export { WeekendMode, WeekMode }

/**
 * PeriodRental object from backend (embedded in MaterialPricing)
 */
export interface PeriodRental {
  hourEnabled: boolean
  hourPriceInCents: number | null
  halfDayEnabled: boolean
  halfDayPriceInCents: number | null
  dayEnabled: boolean
  dayPriceInCents: number | null
  weekendEnabled: boolean
  weekendPriceInCents: number | null
  weekendMode: WeekendMode | null
  weekEnabled: boolean
  weekPriceInCents: number | null
  weekMode: WeekMode | null
  monthEnabled: boolean
  monthPriceInCents: number | null
  yearEnabled: boolean
  yearPriceInCents: number | null
}

/**
 * Single period configuration in UI
 */
export interface PeriodConfig {
  periodType: RentalPeriodType
  enabled: boolean
  priceInCents: number | null
  priceInEuros: number | null
  weekMode?: WeekMode | null
  weekendMode?: WeekendMode | null
}

// ============================================
// CONVERSION FUNCTIONS
// ============================================

/**
 * Convert UI periods array to backend periodRental object
 */
export function periodsToPeriodRental(periods: PeriodConfig[]): PeriodRental {
  const rental: PeriodRental = {
    hourEnabled: false,
    hourPriceInCents: null,
    halfDayEnabled: false,
    halfDayPriceInCents: null,
    dayEnabled: false,
    dayPriceInCents: null,
    weekendEnabled: false,
    weekendPriceInCents: null,
    weekendMode: null,
    weekEnabled: false,
    weekPriceInCents: null,
    weekMode: null,
    monthEnabled: false,
    monthPriceInCents: null,
    yearEnabled: false,
    yearPriceInCents: null,
  }

  periods.forEach((period) => {
    switch (period.periodType) {
      case RentalPeriodType.Hour:
        rental.hourEnabled = period.enabled
        rental.hourPriceInCents = period.priceInCents
        break
      case RentalPeriodType.HalfDay:
        rental.halfDayEnabled = period.enabled
        rental.halfDayPriceInCents = period.priceInCents
        break
      case RentalPeriodType.Day:
        rental.dayEnabled = period.enabled
        rental.dayPriceInCents = period.priceInCents
        break
      case RentalPeriodType.Weekend:
        rental.weekendEnabled = period.enabled
        rental.weekendPriceInCents = period.priceInCents
        rental.weekendMode = period.weekendMode || null
        break
      case RentalPeriodType.Week:
        rental.weekEnabled = period.enabled
        rental.weekPriceInCents = period.priceInCents
        rental.weekMode = period.weekMode || null
        break
      case RentalPeriodType.Month:
        rental.monthEnabled = period.enabled
        rental.monthPriceInCents = period.priceInCents
        break
      case RentalPeriodType.Year:
        rental.yearEnabled = period.enabled
        rental.yearPriceInCents = period.priceInCents
        break
    }
  })

  return rental
}

/**
 * Convert backend periodRental object to UI periods array
 */
export function periodRentalToPeriods(
  periodRental: PeriodRental | null | undefined
): PeriodConfig[] {
  if (!periodRental) {
    return []
  }

  const periods: PeriodConfig[] = []

  if (periodRental.hourEnabled || periodRental.hourPriceInCents !== null) {
    periods.push({
      periodType: RentalPeriodType.Hour,
      enabled: periodRental.hourEnabled,
      priceInCents: periodRental.hourPriceInCents,
      priceInEuros:
        periodRental.hourPriceInCents !== null
          ? periodRental.hourPriceInCents / 100
          : null,
    })
  }

  if (
    periodRental.halfDayEnabled ||
    periodRental.halfDayPriceInCents !== null
  ) {
    periods.push({
      periodType: RentalPeriodType.HalfDay,
      enabled: periodRental.halfDayEnabled,
      priceInCents: periodRental.halfDayPriceInCents,
      priceInEuros:
        periodRental.halfDayPriceInCents !== null
          ? periodRental.halfDayPriceInCents / 100
          : null,
    })
  }

  if (periodRental.dayEnabled || periodRental.dayPriceInCents !== null) {
    periods.push({
      periodType: RentalPeriodType.Day,
      enabled: periodRental.dayEnabled,
      priceInCents: periodRental.dayPriceInCents,
      priceInEuros:
        periodRental.dayPriceInCents !== null
          ? periodRental.dayPriceInCents / 100
          : null,
    })
  }

  if (
    periodRental.weekendEnabled ||
    periodRental.weekendPriceInCents !== null
  ) {
    periods.push({
      periodType: RentalPeriodType.Weekend,
      enabled: periodRental.weekendEnabled,
      priceInCents: periodRental.weekendPriceInCents,
      priceInEuros:
        periodRental.weekendPriceInCents !== null
          ? periodRental.weekendPriceInCents / 100
          : null,
      weekendMode: periodRental.weekendMode,
    })
  }

  if (periodRental.weekEnabled || periodRental.weekPriceInCents !== null) {
    periods.push({
      periodType: RentalPeriodType.Week,
      enabled: periodRental.weekEnabled,
      priceInCents: periodRental.weekPriceInCents,
      priceInEuros:
        periodRental.weekPriceInCents !== null
          ? periodRental.weekPriceInCents / 100
          : null,
      weekMode: periodRental.weekMode,
    })
  }

  if (periodRental.monthEnabled || periodRental.monthPriceInCents !== null) {
    periods.push({
      periodType: RentalPeriodType.Month,
      enabled: periodRental.monthEnabled,
      priceInCents: periodRental.monthPriceInCents,
      priceInEuros:
        periodRental.monthPriceInCents !== null
          ? periodRental.monthPriceInCents / 100
          : null,
    })
  }

  if (periodRental.yearEnabled || periodRental.yearPriceInCents !== null) {
    periods.push({
      periodType: RentalPeriodType.Year,
      enabled: periodRental.yearEnabled,
      priceInCents: periodRental.yearPriceInCents,
      priceInEuros:
        periodRental.yearPriceInCents !== null
          ? periodRental.yearPriceInCents / 100
          : null,
    })
  }

  return periods
}
