/**
 * Domain Layer: Period Configuration
 *
 * This module contains all business rules, types, validations, and transformations
 * related to rental period configuration for materials.
 *
 * It is framework-agnostic and should not depend on React, Chakra, or any UI library.
 */

import {
  RentalPeriodType,
  WeekendMode,
  WeekMode,
} from '@/graphql/api/generated'

// ============================================
// AVAILABILITY SCOPE
// ============================================

export type AvailabilityScope = 'MEMBER_ONLY' | 'COMMUNITY_ONLY' | 'BOTH'

// ============================================
// CONSTANTS
// ============================================

/**
 * All available rental period types in display order
 */
export const ALL_PERIOD_TYPES: readonly RentalPeriodType[] = [
  RentalPeriodType.Hour,
  RentalPeriodType.HalfDay,
  RentalPeriodType.Day,
  RentalPeriodType.Weekend,
  RentalPeriodType.Week,
  RentalPeriodType.Month,
  RentalPeriodType.Year,
] as const

/**
 * Duration units for min/max constraints (only calculable units)
 */
export const DURATION_UNITS = ['HOUR', 'DAY', 'MONTH', 'YEAR'] as const
export type DurationUnit = (typeof DURATION_UNITS)[number]

/**
 * Conversion factors to hours (base unit for calculations)
 */
export const HOURS_PER_UNIT: Record<DurationUnit, number> = {
  HOUR: 1,
  DAY: 24,
  MONTH: 24 * 30, // Approximation: 30 days
  YEAR: 24 * 365, // Approximation: 365 days
}

// ============================================
// DOMAIN TYPES
// ============================================

/**
 * A single rental period configuration
 */
export interface PeriodPricing {
  id?: string
  periodType: RentalPeriodType
  enabled: boolean
  priceInCents?: number | null
  priceInEuros?: number | null
  weekMode?: WeekMode | null
  weekendMode?: WeekendMode | null
}

export interface DayAmplitude {
  /** null = use system default (9h) */
  startHour: number | null
  /** null = use system default (18h) */
  endHour: number | null
}

export const DEFAULT_DAY_AMPLITUDE: DayAmplitude = {
  startHour: null,
  endHour: null,
}
export const DEFAULT_OP_START = 9
export const DEFAULT_OP_END = 18

export function getEffectiveStartHour(a: DayAmplitude): number {
  return a.startHour ?? DEFAULT_OP_START
}

export function getEffectiveEndHour(a: DayAmplitude): number {
  return a.endHour ?? DEFAULT_OP_END
}

export function getAmplitudeInHours(a: DayAmplitude): number {
  return getEffectiveEndHour(a) - getEffectiveStartHour(a)
}

/**
 * Complete period configuration for a material (global or per-community)
 */
export interface PeriodConfig {
  /** The default period type proposed to borrowers */
  defaultPeriodType: RentalPeriodType | null
  /** Minimum rental duration */
  minDuration: number | null
  /** Unit for minimum duration */
  minDurationUnit: DurationUnit | null
  /** Maximum rental duration */
  maxDuration: number | null
  /** Unit for maximum duration */
  maxDurationUnit: DurationUnit | null
  /** Configuration for each period type */
  periods: PeriodPricing[]
  /** Operating hours for the day (affects HOUR and HALF_DAY periods) */
  dayAmplitude: DayAmplitude
}

/**
 * Community-specific period configuration override
 */
export interface CommunityPeriodOverride {
  communityId: string
  communitySlug?: string
  communityName?: string
  /** Override mode: 'simple' uses a single price, 'periods' uses period configuration */
  pricingMode: 'simple' | 'periods'
  /** Simple price when pricingMode is 'simple' */
  simplePrice: number
  /** Period configuration when pricingMode is 'periods' */
  config: PeriodConfig
  /** ID of the MaterialPricing (if it exists) */
  pricingId?: string | null
  /** Availability scope for this community override */
  availabilityScope?: AvailabilityScope | null
  /** Min units a borrower must request per booking in this community context */
  simpleMinQuantityPerUser?: number | null
  /** Max total units a borrower may hold concurrently in this community context */
  simpleMaxQuantityPerUser?: number | null
  /** Min days between the booking request and the booking start date in this community context */
  minBookingDelay?: number | null
  /** Max days between the booking request and the booking start date in this community context */
  maxBookingDelay?: number | null
}

/**
 * Complete pricing configuration for a material
 */
export interface MaterialPricingConfig {
  /** Global pricing mode */
  globalPricingMode: 'simple' | 'periods'
  /** Global simple price (used when globalPricingMode is 'simple') */
  globalSimplePrice: number
  /** Global period configuration (used when globalPricingMode is 'periods') */
  globalConfig: PeriodConfig
  /** Per-community overrides */
  communityOverrides: Map<string, CommunityPeriodOverride>
}

// ============================================
// VALIDATION ERRORS
// ============================================

export type ValidationErrorCode =
  | 'DEFAULT_PERIOD_NOT_ENABLED'
  | 'MISSING_PRICE'
  | 'MIN_GREATER_THAN_MAX'
  | 'NO_PERIODS_ENABLED'
  | 'WEEKEND_MODE_REQUIRED'
  | 'WEEK_MODE_REQUIRED'

export interface ValidationError {
  code: ValidationErrorCode
  message: string
  field?: string
  periodType?: RentalPeriodType
}

/**
 * Get translation key for validation error code
 */
export function getValidationErrorKey(code: ValidationErrorCode): string {
  const keyMap: Record<ValidationErrorCode, string> = {
    DEFAULT_PERIOD_NOT_ENABLED:
      'pooling.material.periodConfig.errors.defaultPeriodNotEnabled',
    MISSING_PRICE: 'pooling.material.periodConfig.errors.missingPrice',
    MIN_GREATER_THAN_MAX:
      'pooling.material.periodConfig.errors.minGreaterThanMax',
    NO_PERIODS_ENABLED: 'pooling.material.periodConfig.errors.noPeriodsEnabled',
    WEEKEND_MODE_REQUIRED:
      'pooling.material.periodConfig.errors.weekendModeRequired',
    WEEK_MODE_REQUIRED: 'pooling.material.periodConfig.errors.weekModeRequired',
  }
  return keyMap[code]
}

// ============================================
// VALIDATION FUNCTIONS
// ============================================

/**
 * Validate that the default period is among enabled periods
 */
export function validateDefaultPeriod(
  config: PeriodConfig
): ValidationError | null {
  const { defaultPeriodType, periods } = config

  if (!defaultPeriodType) {
    return null // No default period is valid
  }

  const enabledPeriodTypes = periods
    .filter((p) => p.enabled)
    .map((p) => p.periodType)

  // Normalize for comparison (handle case sensitivity)
  const normalizedDefault = String(defaultPeriodType).toUpperCase()
  const normalizedEnabled = enabledPeriodTypes.map((t) =>
    String(t).toUpperCase()
  )

  if (!normalizedEnabled.includes(normalizedDefault)) {
    return {
      code: 'DEFAULT_PERIOD_NOT_ENABLED',
      message: `The default period type "${defaultPeriodType}" must be enabled for the material.`,
      field: 'defaultPeriodType',
    }
  }

  return null
}

/**
 * Validate that all enabled periods have a price
 */
export function validatePrices(config: PeriodConfig): ValidationError[] {
  const errors: ValidationError[] = []

  config.periods
    .filter((p) => p.enabled)
    .forEach((period) => {
      // Allow 0 as a valid price (free)
      const hasPrice =
        (period.priceInCents !== null && period.priceInCents !== undefined) ||
        (period.priceInEuros !== null && period.priceInEuros !== undefined)

      if (!hasPrice) {
        errors.push({
          code: 'MISSING_PRICE',
          message: `Price is required for ${period.periodType}`,
          field: `periods.${period.periodType}.price`,
          periodType: period.periodType,
        })
      }
    })

  return errors
}

/**
 * Validate that min duration is less than or equal to max duration
 */
export function validateDurations(
  config: PeriodConfig
): ValidationError | null {
  const { minDuration, minDurationUnit, maxDuration, maxDurationUnit } = config

  if (
    minDuration === null ||
    minDuration === undefined ||
    maxDuration === null ||
    maxDuration === undefined
  ) {
    return null
  }

  // Convert both to hours for comparison
  const minInHours = durationToHours(minDuration, minDurationUnit || 'DAY')
  const maxInHours = durationToHours(maxDuration, maxDurationUnit || 'DAY')

  if (minInHours > maxInHours) {
    return {
      code: 'MIN_GREATER_THAN_MAX',
      message: 'Minimum duration cannot be greater than maximum duration',
      field: 'minDuration',
    }
  }

  return null
}

/**
 * Validate weekend mode is set when weekend period is enabled
 */
export function validateWeekendMode(
  config: PeriodConfig
): ValidationError | null {
  const weekendPeriod = config.periods.find(
    (p) => p.periodType === RentalPeriodType.Weekend && p.enabled
  )

  if (weekendPeriod && !weekendPeriod.weekendMode) {
    return {
      code: 'WEEKEND_MODE_REQUIRED',
      message: 'Weekend mode must be specified when weekend period is enabled',
      field: 'periods.WEEKEND.weekendMode',
      periodType: RentalPeriodType.Weekend,
    }
  }

  return null
}

/**
 * Validate week mode is set when week period is enabled
 */
export function validateWeekMode(config: PeriodConfig): ValidationError | null {
  const weekPeriod = config.periods.find(
    (p) => p.periodType === RentalPeriodType.Week && p.enabled
  )

  if (weekPeriod && !weekPeriod.weekMode) {
    return {
      code: 'WEEK_MODE_REQUIRED',
      message: 'Week mode must be specified when week period is enabled',
      field: 'periods.WEEK.weekMode',
      periodType: RentalPeriodType.Week,
    }
  }

  return null
}

/**
 * Run all validations on a period configuration
 */
export function validatePeriodConfig(config: PeriodConfig): ValidationError[] {
  const errors: ValidationError[] = []

  const defaultPeriodError = validateDefaultPeriod(config)
  if (defaultPeriodError) errors.push(defaultPeriodError)

  const priceErrors = validatePrices(config)
  errors.push(...priceErrors)

  const durationError = validateDurations(config)
  if (durationError) errors.push(durationError)

  const weekendError = validateWeekendMode(config)
  if (weekendError) errors.push(weekendError)

  const weekError = validateWeekMode(config)
  if (weekError) errors.push(weekError)

  return errors
}

// ============================================
// TRANSFORMATION FUNCTIONS
// ============================================

/**
 * Convert price from euros to cents
 */
export function eurosToCents(euros: number): number {
  return Math.round(euros * 100)
}

/**
 * Convert price from cents to euros
 */
export function centsToEuros(cents: number): number {
  return cents / 100
}

/**
 * Convert a duration value to hours
 */
export function durationToHours(value: number, unit: DurationUnit): number {
  return value * HOURS_PER_UNIT[unit]
}

/**
 * Convert hours to a specific duration unit
 */
export function hoursToDuration(hours: number, unit: DurationUnit): number {
  return hours / HOURS_PER_UNIT[unit]
}

/**
 * Normalize period type to uppercase (API format)
 */
export function normalizePeriodType(periodType: string): RentalPeriodType {
  const normalized = String(periodType).toUpperCase()

  // Handle special case for HALF_DAY
  if (normalized === 'HALFDAY') return RentalPeriodType.HalfDay

  // Map to enum
  const mapping: Record<string, RentalPeriodType> = {
    HOUR: RentalPeriodType.Hour,
    HALF_DAY: RentalPeriodType.HalfDay,
    DAY: RentalPeriodType.Day,
    WEEKEND: RentalPeriodType.Weekend,
    WEEK: RentalPeriodType.Week,
    MONTH: RentalPeriodType.Month,
    YEAR: RentalPeriodType.Year,
  }

  return mapping[normalized] || (periodType as RentalPeriodType)
}

/**
 * Create an empty period configuration with all periods initialized
 */
export function createEmptyPeriodConfig(): PeriodConfig {
  return {
    defaultPeriodType: null,
    minDuration: null,
    minDurationUnit: 'DAY',
    maxDuration: null,
    maxDurationUnit: 'DAY',
    dayAmplitude: { startHour: null, endHour: null },
    periods: ALL_PERIOD_TYPES.map((periodType) => ({
      periodType,
      enabled: false,
      priceInCents: null,
      priceInEuros: null,
      weekMode: periodType === RentalPeriodType.Week ? WeekMode.MonFri : null,
      weekendMode:
        periodType === RentalPeriodType.Weekend ? WeekendMode.FullOnly : null,
    })),
  }
}

/**
 * Create an empty community override
 */
export function createEmptyCommunityOverride(
  communityId: string,
  communitySlug?: string,
  communityName?: string
): CommunityPeriodOverride {
  return {
    communityId,
    communitySlug,
    communityName,
    pricingMode: 'simple',
    simplePrice: 0,
    config: createEmptyPeriodConfig(),
    pricingId: null,
  }
}

// ============================================
// API TRANSFORMATION FUNCTIONS
// ============================================

export interface ApiRentalPeriod {
  id?: string
  periodType: RentalPeriodType
  priceInCents?: number | null
  enabled: boolean
  weekMode?: WeekMode | null
  weekendMode?: WeekendMode | null
}

export interface ApiCircleRentalPeriod {
  id?: string
  circle: string
  periodType: RentalPeriodType
  priceInCents?: number | null
  enabled: boolean
  minDuration?: number | null
  maxDuration?: number | null
}

/**
 * Transform period config to API format for global rental periods
 */
export function periodConfigToApiInput(config: PeriodConfig): {
  defaultPeriodType: string | undefined
  minDuration: number | undefined
  maxDuration: number | undefined
  rentalPeriods: ApiRentalPeriod[]
} {
  const enabledPeriods = config.periods.filter((p) => p.enabled)

  return {
    defaultPeriodType: config.defaultPeriodType
      ? normalizePeriodType(config.defaultPeriodType).toLowerCase()
      : undefined,
    minDuration: config.minDuration ?? undefined,
    maxDuration: config.maxDuration ?? undefined,
    rentalPeriods: enabledPeriods.map((p) => ({
      id: p.id,
      periodType: normalizePeriodType(p.periodType),
      priceInCents:
        p.priceInEuros !== null && p.priceInEuros !== undefined
          ? eurosToCents(p.priceInEuros)
          : (p.priceInCents ?? undefined),
      enabled: p.enabled,
      weekMode: p.weekMode ?? undefined,
      weekendMode: p.weekendMode ?? undefined,
    })),
  }
}

/**
 * Transform community overrides to API format for circle rental periods
 */
export function communityOverridesToApiInput(
  overrides: Map<string, CommunityPeriodOverride>
): ApiCircleRentalPeriod[] {
  const result: ApiCircleRentalPeriod[] = []

  overrides.forEach((override) => {
    if (override.pricingMode !== 'periods') return

    override.config.periods
      .filter((p) => p.enabled)
      .forEach((period) => {
        result.push({
          circle: override.communityId,
          periodType: normalizePeriodType(period.periodType),
          priceInCents:
            period.priceInEuros !== null && period.priceInEuros !== undefined
              ? eurosToCents(period.priceInEuros)
              : (period.priceInCents ?? undefined),
          enabled: period.enabled,
          minDuration: override.config.minDuration ?? undefined,
          maxDuration: override.config.maxDuration ?? undefined,
        })
      })
  })

  return result
}

/**
 * Transform API response to period config
 */
export function apiResponseToPeriodConfig(
  data: {
    defaultPeriodType?: string | null
    minDuration?: number | null
    maxDuration?: number | null
    rentalPeriods?: {
      edges?: Array<{
        node?: {
          id?: string
          periodType?: RentalPeriodType
          priceInCents?: number | null
          priceInEuros?: number | null
          enabled?: boolean
          weekMode?: WeekMode | null
          weekendMode?: WeekendMode | null
        }
      } | null>
    } | null
  } | null
): PeriodConfig {
  const config = createEmptyPeriodConfig()

  if (!data) return config

  config.defaultPeriodType = data.defaultPeriodType
    ? normalizePeriodType(data.defaultPeriodType)
    : null
  config.minDuration = data.minDuration ?? null
  config.maxDuration = data.maxDuration ?? null

  // Merge API periods with default periods
  const apiPeriods = data.rentalPeriods?.edges ?? []
  apiPeriods.forEach((edge) => {
    const node = edge?.node
    if (!node?.periodType) return

    const index = config.periods.findIndex(
      (p) => p.periodType === node.periodType
    )
    if (index >= 0) {
      config.periods[index] = {
        id: node.id,
        periodType: node.periodType,
        enabled: node.enabled ?? false,
        priceInCents: node.priceInCents,
        priceInEuros:
          node.priceInEuros ??
          (node.priceInCents ? centsToEuros(node.priceInCents) : null),
        weekMode: node.weekMode,
        weekendMode: node.weekendMode,
      }
    }
  })

  return config
}

// ============================================
// PRICE SUGGESTION LOGIC
// ============================================

/**
 * Price multipliers relative to DAY price
 * - DAY is the reference (1.0)
 * - Other periods are derived from day price
 */
export const PERIOD_PRICE_MULTIPLIERS: Record<RentalPeriodType, number> = {
  [RentalPeriodType.Hour]: 0.25,
  [RentalPeriodType.HalfDay]: 0.75,
  [RentalPeriodType.Day]: 1.0,
  [RentalPeriodType.Weekend]: 1.5,
  // Week depends on weekMode - default is without weekend (MonFri)
  [RentalPeriodType.Week]: 4.0,
  [RentalPeriodType.Month]: 22.0,
  [RentalPeriodType.Year]: 250.0,
}

/**
 * Get multiplier for week period based on week mode
 */
export function getWeekMultiplier(weekMode?: WeekMode | null): number {
  if (weekMode === WeekMode.MonSun) {
    return 5.0 // Monday to Sunday (with weekend)
  }
  return 4.0 // Monday to Friday (without weekend)
}

/**
 * Round price to nearest 50 cents (0.50€)
 */
export function roundToNearest50Cents(price: number): number {
  return Math.round(price * 2) / 2
}

/**
 * Calculate suggested price for a period based on a reference price
 *
 * @param targetPeriod The period type to calculate price for
 * @param referencePrice The reference price (in euros)
 * @param referencePeriod The period type of the reference price (default: DAY)
 * @param weekMode The week mode (for WEEK period calculation)
 * @returns Suggested price in euros, rounded to nearest 50 cents
 */
export function calculateSuggestedPrice(
  targetPeriod: RentalPeriodType,
  referencePrice: number,
  referencePeriod: RentalPeriodType = RentalPeriodType.Day,
  weekMode?: WeekMode | null
): number {
  if (referencePrice <= 0) return 0

  // Get multipliers
  const referenceMultiplier =
    referencePeriod === RentalPeriodType.Week
      ? getWeekMultiplier(weekMode)
      : PERIOD_PRICE_MULTIPLIERS[referencePeriod]

  let targetMultiplier = PERIOD_PRICE_MULTIPLIERS[targetPeriod]
  if (targetPeriod === RentalPeriodType.Week) {
    targetMultiplier = getWeekMultiplier(weekMode)
  }

  // Calculate day price from reference
  const dayPrice = referencePrice / referenceMultiplier

  // Calculate target price
  const suggestedPrice = dayPrice * targetMultiplier

  return roundToNearest50Cents(suggestedPrice)
}

/**
 * Get suggested price for a newly enabled period
 *
 * Priority:
 * 1. Use DAY price if available in the config
 * 2. Use reference price with its period type as fallback
 * 3. Use any enabled period with a price
 *
 * @param config Current period configuration
 * @param targetPeriod The period to get suggestion for
 * @param referencePrice The reference price as fallback (in euros)
 * @param referencePeriodType The period type of the reference price (default: DAY)
 * @param weekMode Week mode for week period calculation
 * @returns Suggested price in euros, or null if no reference available
 */
export function getSuggestedPriceForPeriod(
  config: PeriodConfig,
  targetPeriod: RentalPeriodType,
  referencePrice: number = 0,
  referencePeriodType: RentalPeriodType = RentalPeriodType.Day,
  weekMode?: WeekMode | null
): number | null {
  // Find the DAY period first (best reference)
  const dayPeriod = config.periods.find(
    (p) => p.periodType === RentalPeriodType.Day && p.enabled && p.priceInEuros
  )

  if (dayPeriod?.priceInEuros) {
    return calculateSuggestedPrice(
      targetPeriod,
      dayPeriod.priceInEuros,
      RentalPeriodType.Day,
      weekMode
    )
  }

  // Fallback to reference price with its actual period type
  if (referencePrice > 0) {
    return calculateSuggestedPrice(
      targetPeriod,
      referencePrice,
      referencePeriodType,
      weekMode
    )
  }

  // Try to find any enabled period with a price
  const periodWithPrice = config.periods.find(
    (p) => p.enabled && p.priceInEuros && p.priceInEuros > 0
  )

  if (periodWithPrice?.priceInEuros) {
    const weekPeriod = config.periods.find(
      (p) => p.periodType === RentalPeriodType.Week
    )
    return calculateSuggestedPrice(
      targetPeriod,
      periodWithPrice.priceInEuros,
      periodWithPrice.periodType,
      weekPeriod?.weekMode
    )
  }

  return null
}

/**
 * Check if a price input should be updated with suggestion
 *
 * @param isDirty Whether the user has manually changed the value
 * @param currentValue Current price value
 * @returns true if suggestion should be applied
 */
export function shouldApplySuggestion(
  isDirty: boolean,
  currentValue: number | null | undefined
): boolean {
  // Always apply if value is empty/zero
  if (
    currentValue === null ||
    currentValue === undefined ||
    currentValue === 0
  ) {
    return true
  }

  // Don't apply if user has manually changed the value
  return !isDirty
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Get enabled period types from a config
 */
export function getEnabledPeriodTypes(
  config: PeriodConfig
): RentalPeriodType[] {
  return config.periods.filter((p) => p.enabled).map((p) => p.periodType)
}

/**
 * Get a specific period from config by type
 */
export function getPeriodByType(
  config: PeriodConfig,
  periodType: RentalPeriodType
): PeriodPricing | undefined {
  return config.periods.find((p) => p.periodType === periodType)
}

/**
 * Check if a period type is enabled
 */
export function isPeriodEnabled(
  config: PeriodConfig,
  periodType: RentalPeriodType
): boolean {
  const period = getPeriodByType(config, periodType)
  return period?.enabled ?? false
}

/**
 * Get translation key for period type
 */
export function getPeriodTypeLabelKey(periodType: RentalPeriodType): string {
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

/**
 * Get translation key for duration unit
 */
export function getDurationUnitLabelKey(unit: DurationUnit): string {
  const keyMap: Record<DurationUnit, string> = {
    HOUR: 'pooling.material.periodConfig.durationUnit.hour',
    DAY: 'pooling.material.periodConfig.durationUnit.day',
    MONTH: 'pooling.material.periodConfig.durationUnit.month',
    YEAR: 'pooling.material.periodConfig.durationUnit.year',
  }
  return keyMap[unit]
}

/**
 * Map a rental period type to its base duration unit
 *
 * This defines the natural unit for expressing durations when a specific
 * period type is enabled. For example:
 * - If only MONTH is enabled, durations should be in months
 * - If HOUR is enabled, durations can be in hours
 */
export function periodTypeToBaseUnit(
  periodType: RentalPeriodType
): DurationUnit {
  switch (periodType) {
    case RentalPeriodType.Hour:
      return 'HOUR'
    case RentalPeriodType.HalfDay:
    case RentalPeriodType.Day:
    case RentalPeriodType.Weekend:
    case RentalPeriodType.Week:
      return 'DAY'
    case RentalPeriodType.Month:
      return 'MONTH'
    case RentalPeriodType.Year:
      return 'YEAR'
    default:
      return 'DAY'
  }
}

/**
 * Get available duration units based on enabled period types
 *
 * Returns only the units that make sense for the currently enabled periods.
 * For example, if only MONTH is enabled, returns ['MONTH'].
 * If DAY and MONTH are enabled, returns ['DAY', 'MONTH'].
 */
export function getAvailableDurationUnits(
  config: PeriodConfig
): DurationUnit[] {
  const enabledPeriods = config.periods.filter((p) => p.enabled)

  if (enabledPeriods.length === 0) {
    return ['DAY'] // Default fallback
  }

  // Get unique base units from enabled periods
  const units = new Set<DurationUnit>()
  enabledPeriods.forEach((p) => {
    units.add(periodTypeToBaseUnit(p.periodType))
  })

  // Return sorted by granularity (smallest to largest)
  const sortOrder: DurationUnit[] = ['HOUR', 'DAY', 'MONTH', 'YEAR']
  return sortOrder.filter((unit) => units.has(unit))
}

/**
 * Get the most appropriate default duration unit for a config
 *
 * Returns the smallest available unit (most granular)
 */
export function getDefaultDurationUnit(config: PeriodConfig): DurationUnit {
  const available = getAvailableDurationUnits(config)
  return available[0] || 'DAY'
}
