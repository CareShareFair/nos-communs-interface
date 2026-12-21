/**
 * Domain Layer: Booking Types
 *
 * Types for the enriched booking API with period breakdown,
 * constraints, and available periods for the tariff grid.
 */

import { RentalPeriodType } from '@/graphql/api/generated'

// ============================================
// BOOKING PERIOD (from API response)
// ============================================

/**
 * A single period in the booking breakdown
 * Represents a slice of the booking with its tariff type
 */
export interface BookingPeriod {
  id: string
  startDate: string
  endDate: string
  /** Total price for this period in cents */
  price: number
  /** Total price for this period in euros */
  priceInEuros: number
  /** Type of period (hour, day, weekend, week, month, year) */
  periodType: string
  /** Number of units (e.g., 2 hours, 3 days) */
  quantity: number
  /** Unit price in cents */
  unitPriceInCents: number
  /** Unit price in euros */
  unitPriceInEuros: number
  /** Total price in euros (alias for priceInEuros) */
  totalPriceInEuros: number
  /** Number of instances for this period (varies when partial availability) */
  effectiveInstanceCount?: number
}

/** Option line in price breakdown (booking detail, etc.). */
export interface BookingOptionBreakdownLine {
  id: string
  title: string
  quantity: number
  lineTotalEuros: number
  detail?: string | null
  /** Linked material periods (accessory option), same granularity as the main rental. */
  accessoryPeriods?: BookingPeriod[]
  accessoryBookingRequestedQuantity?: number
  accessoryInstanceManagementEnabled?: boolean
}

// ============================================
// BOOKING CONSTRAINTS (from API response)
// ============================================

/**
 * Operating hours for the material
 */
export interface OperatingHours {
  start: string // "09:00"
  end: string // "18:00"
}

/**
 * Duration constraints for booking
 */
export interface BookingConstraints {
  minDuration: number | null
  minDurationUnit: string | null // "hours" | "days" | "weeks" | "months" | "years"
  maxDuration: number | null
  maxDurationUnit: string | null
  /** Min days between the booking request and the booking start date */
  minBookingDelay: number | null
  /** Max days between the booking request and the booking start date */
  maxBookingDelay: number | null
  operatingHours: OperatingHours | null
}

// ============================================
// AVAILABLE PERIODS (tariff grid)
// ============================================

/**
 * A single available period type with its price
 * Used to display the tariff grid
 */
export interface AvailablePeriod {
  periodType: string
  priceInCents: number | null
  priceInEuros?: number | null
  enabled: boolean
  /** Whether this price comes from a circle-specific configuration */
  isCircleSpecific?: boolean
  /** The circle providing this price (only if isCircleSpecific) */
  circle?: {
    id: string
    name: string
  } | null
}

// ============================================
// BOOKING ESTIMATE (full API response)
// ============================================

/**
 * Complete booking estimate response from API
 */
export interface BookingEstimate {
  id: string
  /** Total price in cents */
  price: number
  /** Total price in euros */
  priceInEuros: number
  startDate: string
  endDate: string
  status: string
  /** Breakdown of periods with their tariffs */
  periods: BookingPeriod[]
  /** Duration constraints */
  constraints: BookingConstraints | null
  /** Available period types with prices (tariff grid) */
  availablePeriods: AvailablePeriod[]
}

// ============================================
// PERIOD COLORS
// ============================================

/**
 * Color configuration for each period type
 * Used for visual distinction in calendar and breakdown
 */
export interface PeriodColor {
  bg: string // Background color
  bgLight: string // Light background for hover/selection
  text: string // Text color
  border: string // Border color
}

/**
 * Mapping of period types to their colors
 */
export type PeriodColorMap = Record<string, PeriodColor>

/**
 * Default colors for each period type
 * Using Chakra UI color tokens
 */
export const PERIOD_COLORS: PeriodColorMap = {
  hour: {
    bg: 'purple.500',
    bgLight: 'purple.100',
    text: 'purple.700',
    border: 'purple.300',
  },
  half_day: {
    bg: 'orange.500',
    bgLight: 'orange.100',
    text: 'orange.700',
    border: 'orange.300',
  },
  day: {
    bg: 'brand.500',
    bgLight: 'brand.100',
    text: 'brand.700',
    border: 'brand.300',
  },
  weekend: {
    bg: 'blue.500',
    bgLight: 'blue.100',
    text: 'blue.700',
    border: 'blue.300',
  },
  week: {
    bg: 'green.500',
    bgLight: 'green.100',
    text: 'green.700',
    border: 'green.300',
  },
  month: {
    bg: 'purple.500',
    bgLight: 'purple.100',
    text: 'purple.700',
    border: 'purple.300',
  },
  year: {
    bg: 'pink.500',
    bgLight: 'pink.100',
    text: 'pink.700',
    border: 'pink.300',
  },
}

/**
 * Get color for a period type
 */
export function getPeriodColor(periodType: string): PeriodColor {
  const normalized = periodType.toLowerCase()
  return PERIOD_COLORS[normalized] || PERIOD_COLORS.day
}

// ============================================
// PERIOD TYPE HELPERS
// ============================================

/**
 * Period type display order (for consistent UI ordering)
 */
export const PERIOD_TYPE_ORDER: string[] = [
  'hour',
  'half_day',
  'day',
  'weekend',
  'week',
  'month',
  'year',
]

/**
 * Get translation key for period type
 */
export function getPeriodTypeLabelKey(periodType: string): string {
  const keyMap: Record<string, string> = {
    hour: 'pooling.booking.periodType.hour',
    half_day: 'pooling.booking.periodType.halfDay',
    day: 'pooling.booking.periodType.day',
    weekend: 'pooling.booking.periodType.weekend',
    week: 'pooling.booking.periodType.week',
    month: 'pooling.booking.periodType.month',
    year: 'pooling.booking.periodType.year',
  }
  const normalized = periodType.toLowerCase()
  return keyMap[normalized] || `pooling.booking.periodType.${normalized}`
}

/**
 * Get translation key for duration unit
 */
export function getDurationUnitLabelKey(unit: string): string {
  const keyMap: Record<string, string> = {
    hours: 'pooling.booking.durationUnit.hours',
    days: 'pooling.booking.durationUnit.days',
    weeks: 'pooling.booking.durationUnit.weeks',
    months: 'pooling.booking.durationUnit.months',
    years: 'pooling.booking.durationUnit.years',
  }
  const normalized = unit.toLowerCase()
  return keyMap[normalized] || `pooling.booking.durationUnit.${normalized}`
}

// ============================================
// DATE RANGE HELPERS
// ============================================

/**
 * Normalize a date to midnight local time (removes time component)
 * This ensures consistent date comparison regardless of timezone
 */
function normalizeToLocalMidnight(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

/**
 * Parse an API date string and return a local date at midnight
 * Handles ISO strings like "2025-12-08T00:00:00+00:00"
 */
function parseApiDateToLocal(dateStr: string): Date {
  // Extract just the date part (YYYY-MM-DD) to avoid timezone issues
  const datePart = dateStr.split('T')[0]
  const [year, month, day] = datePart.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/**
 * Represents a date range for calendar coloring with price info
 */
export interface DateColorRange {
  startDate: Date
  endDate: Date
  periodType: string
  color: PeriodColor
  /** Unit price in euros for this period */
  unitPriceInEuros: number
  /** Quantity of units in this period */
  quantity: number
}

/**
 * Period info for a specific date (for tooltip display)
 */
export interface DatePeriodInfo {
  periodType: string
  color: PeriodColor
  unitPriceInEuros: number
}

/**
 * Convert booking periods to date color ranges
 * Parses API dates to local dates for proper calendar comparison
 */
export function periodsToColorRanges(
  periods: BookingPeriod[]
): DateColorRange[] {
  const ranges = periods.map((period) => {
    const startDate = parseApiDateToLocal(period.startDate)
    const endDate = parseApiDateToLocal(period.endDate)
    const range = {
      startDate,
      endDate,
      periodType: period.periodType,
      color: getPeriodColor(period.periodType),
      unitPriceInEuros: period.unitPriceInEuros,
      quantity: period.quantity,
    }
    return range
  })
  return ranges
}

/**
 * Check if a date falls within any period and return its color
 * Normalizes dates before comparison to handle timezone differences
 */
export function getDateColor(
  date: Date,
  colorRanges: DateColorRange[]
): PeriodColor | null {
  const normalizedDate = normalizeToLocalMidnight(date)

  for (const range of colorRanges) {
    if (normalizedDate >= range.startDate && normalizedDate <= range.endDate) {
      return range.color
    }
  }
  return null
}

/**
 * Check if a date falls within any period and return the period type
 * Normalizes dates before comparison to handle timezone differences
 */
export function getDatePeriodType(
  date: Date,
  colorRanges: DateColorRange[]
): string | null {
  const normalizedDate = normalizeToLocalMidnight(date)

  for (const range of colorRanges) {
    if (normalizedDate >= range.startDate && normalizedDate <= range.endDate) {
      return range.periodType
    }
  }
  return null
}

/**
 * Get full period info for a date (for tooltip display)
 * Normalizes dates before comparison to handle timezone differences
 */
export function getDatePeriodInfo(
  date: Date,
  colorRanges: DateColorRange[]
): DatePeriodInfo | null {
  const normalizedDate = normalizeToLocalMidnight(date)

  for (const range of colorRanges) {
    if (normalizedDate >= range.startDate && normalizedDate <= range.endDate) {
      return {
        periodType: range.periodType,
        color: range.color,
        unitPriceInEuros: range.unitPriceInEuros,
      }
    }
  }
  return null
}

// ============================================
// PARSING HELPERS
// ============================================

/**
 * Parse constraints from API response (Iterable type)
 */
export function parseConstraints(data: unknown): BookingConstraints | null {
  if (!data || typeof data !== 'object') return null

  const obj = data as Record<string, unknown>

  return {
    minDuration: typeof obj.minDuration === 'number' ? obj.minDuration : null,
    minDurationUnit:
      typeof obj.minDurationUnit === 'string' ? obj.minDurationUnit : null,
    maxDuration: typeof obj.maxDuration === 'number' ? obj.maxDuration : null,
    maxDurationUnit:
      typeof obj.maxDurationUnit === 'string' ? obj.maxDurationUnit : null,
    minBookingDelay:
      typeof obj.minBookingDelay === 'number' ? obj.minBookingDelay : null,
    maxBookingDelay:
      typeof obj.maxBookingDelay === 'number' ? obj.maxBookingDelay : null,
    operatingHours:
      obj.operatingHours && typeof obj.operatingHours === 'object'
        ? {
            start:
              (obj.operatingHours as Record<string, string>).start || '09:00',
            end: (obj.operatingHours as Record<string, string>).end || '18:00',
          }
        : null,
  }
}

/**
 * Parse available periods from API response (Iterable type)
 */
export function parseAvailablePeriods(data: unknown): AvailablePeriod[] {
  if (!Array.isArray(data)) return []

  return data.map((item) => ({
    periodType: typeof item.periodType === 'string' ? item.periodType : '',
    priceInCents:
      typeof item.priceInCents === 'number' ? item.priceInCents : null,
    enabled: typeof item.enabled === 'boolean' ? item.enabled : false,
  }))
}

/**
 * Parse booking period from API response
 */
export function parseBookingPeriod(data: unknown): BookingPeriod | null {
  if (!data || typeof data !== 'object') return null

  const obj = data as Record<string, unknown>

  return {
    id: String(obj.id || ''),
    startDate: String(obj.startDate || ''),
    endDate: String(obj.endDate || ''),
    price: typeof obj.price === 'number' ? obj.price : 0,
    priceInEuros: typeof obj.priceInEuros === 'number' ? obj.priceInEuros : 0,
    periodType: typeof obj.periodType === 'string' ? obj.periodType : 'day',
    quantity: typeof obj.quantity === 'number' ? obj.quantity : 1,
    unitPriceInCents:
      typeof obj.unitPriceInCents === 'number' ? obj.unitPriceInCents : 0,
    unitPriceInEuros:
      typeof obj.unitPriceInEuros === 'number' ? obj.unitPriceInEuros : 0,
    totalPriceInEuros:
      typeof obj.totalPriceInEuros === 'number'
        ? obj.totalPriceInEuros
        : typeof obj.priceInEuros === 'number'
          ? obj.priceInEuros
          : 0,
    effectiveInstanceCount:
      typeof obj.effectiveInstanceCount === 'number'
        ? obj.effectiveInstanceCount
        : undefined,
  }
}

/**
 * For `Material.bookings(status_list: …)` on the owner calendar.
 * Draft estimates (`estimating`) are omitted at the API by not listing them here.
 * Include `returned` so past returns still appear on the planning calendar.
 * Nos Communs (14 décembre 2026) : la fiche d'un objet et l'aperçu de la recherche utilisent
 * `STATUTS_FICHE_OBJET` (src/nosCommuns/statutsFicheObjet.ts), sans les prêts rendus.
 */
export const MATERIAL_BOOKING_STATUSES_FOR_AVAILABILITY: string[] = [
  'pending',
  'counter_proposal',
  'confirmed',
  'returned',
]
