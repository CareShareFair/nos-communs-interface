/**
 * Zustand Store: Period Configuration
 *
 * Centralized state management for rental period configuration.
 * Handles both global configuration and community-specific overrides.
 */

import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { useShallow } from 'zustand/react/shallow'

import {
  ALL_PERIOD_TYPES,
  AvailabilityScope,
  calculateSuggestedPrice,
  centsToEuros,
  CommunityPeriodOverride,
  createEmptyCommunityOverride,
  createEmptyPeriodConfig,
  DayAmplitude,
  DurationUnit,
  eurosToCents,
  getEnabledPeriodTypes,
  getSuggestedPriceForPeriod,
  getWeekMultiplier,
  normalizePeriodType,
  PeriodConfig,
  PeriodPricing,
  shouldApplySuggestion,
  validatePeriodConfig,
  ValidationError,
} from '@/domain/pooling/periodConfig'
import {
  PeriodRental,
  periodRentalToPeriods,
  periodsToPeriodRental,
  WeekendMode,
  WeekMode,
} from '@/domain/pooling/periodRentalHelpers'
import { RentalPeriodType } from '@/graphql/api/generated'

// ============================================
// STORE STATE TYPE
// ============================================

export interface PeriodConfigState {
  // Global configuration
  globalPricingMode: 'simple' | 'periods'
  globalSimplePrice: number
  globalSimplePricePeriodType: RentalPeriodType // Period type for simple price (HOUR, DAY, MONTH, YEAR)
  globalSimpleMinDuration: number | null
  globalSimpleMaxDuration: number | null
  globalSimpleMinQuantityPerUser: number | null
  globalSimpleMaxQuantityPerUser: number | null
  // Advance-booking delay limits in days (mode-independent, like quantity limits)
  globalMinBookingDelay: number | null
  globalMaxBookingDelay: number | null
  globalConfig: PeriodConfig
  globalPricingId: string | null // ID of the global MaterialPricing
  globalAvailabilityScope: AvailabilityScope

  // Community overrides (key = communityId)
  communityOverrides: Record<string, CommunityPeriodOverride>

  // Selected communities (enabled for sharing, even without custom pricing)
  // key = communityId, value = { slug, name, pricingId }
  selectedCommunities: Record<
    string,
    { slug: string; name: string; pricingId?: string | null }
  >

  // UI state (using Record instead of Set for Immer compatibility)
  expandedCommunities: Record<string, boolean>

  // Dirty tracking - tracks which price fields have been manually edited
  // Format: "periodType" for global, "communityId:periodType" for community
  dirtyPrices: Record<string, boolean>

  // Validation
  globalValidationErrors: ValidationError[]
  communityValidationErrors: Record<string, ValidationError[]>

  // Initialization flag
  initialized: boolean
}

// ============================================
// STORE ACTIONS TYPE
// ============================================

export interface PeriodConfigActions {
  // Initialization
  initializeFromMaterial: (data: {
    price?: number
    userPricingPeriods?: any // JSON array with actual pricing data
    pricings?: {
      edges?: Array<{
        node?: {
          id?: string
          circle?: { id: string; slug?: string; name?: string } | null
          pricingMode?: string | null
          availabilityScope?: string | null
          defaultPeriodType?: string | null
          minDuration?: number | null
          maxDuration?: number | null
          minQuantityPerUser?: number | null
          maxQuantityPerUser?: number | null
          minBookingDelay?: number | null
          maxBookingDelay?: number | null
          dayAmplitudeStartHour?: number | null
          dayAmplitudeEndHour?: number | null
          enabled?: boolean
          pricingConfigs?: {
            edges?: Array<{
              node?: {
                id?: string
                periodType?: string
                enabled?: boolean
                priceInCents?: number
                mode?: string | null
              }
            } | null>
          } | null
        }
      } | null>
    } | null
  }) => void

  reset: () => void

  // Global configuration actions
  setGlobalPricingMode: (mode: 'simple' | 'periods') => void
  setGlobalSimplePrice: (price: number) => void
  setGlobalSimplePricePeriodType: (periodType: RentalPeriodType) => void
  setGlobalSimpleMinDuration: (value: number | null) => void
  setGlobalSimpleMaxDuration: (value: number | null) => void
  setGlobalSimpleMinQuantityPerUser: (value: number | null) => void
  setGlobalSimpleMaxQuantityPerUser: (value: number | null) => void
  setGlobalMinBookingDelay: (value: number | null) => void
  setGlobalMaxBookingDelay: (value: number | null) => void
  setGlobalDefaultPeriod: (periodType: RentalPeriodType | null) => void
  setGlobalMinDuration: (value: number | null) => void
  setGlobalMinDurationUnit: (unit: DurationUnit) => void
  setGlobalMaxDuration: (value: number | null) => void
  setGlobalMaxDurationUnit: (unit: DurationUnit) => void
  toggleGlobalPeriod: (periodType: RentalPeriodType, enabled: boolean) => void
  setGlobalPeriodPrice: (
    periodType: RentalPeriodType,
    priceInEuros: number | null,
    markDirty?: boolean
  ) => void
  setGlobalWeekendMode: (mode: WeekendMode) => void
  setGlobalWeekMode: (mode: WeekMode) => void
  setGlobalDayAmplitude: (amplitude: DayAmplitude) => void
  setGlobalAvailabilityScope: (scope: AvailabilityScope) => void

  // Community override actions
  createCommunityOverride: (
    communityId: string,
    communitySlug?: string,
    communityName?: string
  ) => void
  removeCommunityOverride: (communityId: string) => void
  setCommunityPricingMode: (
    communityId: string,
    mode: 'simple' | 'periods'
  ) => void
  setCommunitySimplePrice: (communityId: string, price: number) => void
  setCommunityDefaultPeriod: (
    communityId: string,
    periodType: RentalPeriodType | null
  ) => void
  setCommunityMinDuration: (communityId: string, value: number | null) => void
  setCommunityMinDurationUnit: (communityId: string, unit: DurationUnit) => void
  setCommunityMaxDuration: (communityId: string, value: number | null) => void
  setCommunityMaxDurationUnit: (communityId: string, unit: DurationUnit) => void
  setCommunityMinQuantityPerUser: (
    communityId: string,
    value: number | null
  ) => void
  setCommunityMaxQuantityPerUser: (
    communityId: string,
    value: number | null
  ) => void
  setCommunityMinBookingDelay: (
    communityId: string,
    value: number | null
  ) => void
  setCommunityMaxBookingDelay: (
    communityId: string,
    value: number | null
  ) => void
  toggleCommunityPeriod: (
    communityId: string,
    periodType: RentalPeriodType,
    enabled: boolean
  ) => void
  setCommunityPeriodPrice: (
    communityId: string,
    periodType: RentalPeriodType,
    priceInEuros: number | null,
    markDirty?: boolean
  ) => void
  setCommunityWeekendMode: (communityId: string, mode: WeekendMode) => void
  setCommunityWeekMode: (communityId: string, mode: WeekMode) => void
  setCommunityDayAmplitude: (
    communityId: string,
    amplitude: DayAmplitude
  ) => void
  setCommunityAvailabilityScope: (
    communityId: string,
    scope: AvailabilityScope
  ) => void

  // Dirty tracking actions
  markPriceDirty: (periodType: RentalPeriodType, communityId?: string) => void
  isPriceDirty: (periodType: RentalPeriodType, communityId?: string) => boolean
  clearDirtyPrices: () => void

  // Selected communities actions
  setSelectedCommunity: (
    communityId: string,
    slug: string,
    name: string,
    selected: boolean
  ) => void
  clearSelectedCommunities: () => void

  // UI actions
  toggleCommunityExpanded: (communityId: string) => void
  setCommunityExpanded: (communityId: string, expanded: boolean) => void

  // Selectors
  getGlobalEnabledPeriods: () => RentalPeriodType[]
  getCommunityConfig: (communityId: string) => CommunityPeriodOverride | null
  hasCommunityOverride: (communityId: string) => boolean
  isCommunityExpanded: (communityId: string) => boolean
  isCommunitySelected: (communityId: string) => boolean
  getPeriodError: (
    periodType: RentalPeriodType,
    communityId?: string
  ) => ValidationError | null
  getGlobalNonPeriodErrors: () => ValidationError[]

  // API transformation
  toApiInput: () => {
    pricings: Array<{
      id?: string
      circle?: string // undefined for global pricing, string for community pricing
      pricingMode: 'UNIQUE' | 'MULTI_PERIOD' | 'INHERIT'
      availabilityScope?: AvailabilityScope
      defaultPeriodType?: string
      minDuration?: number
      maxDuration?: number
      minBookingDelay?: number | null
      maxBookingDelay?: number | null
      dayAmplitudeStartHour?: number
      dayAmplitudeEndHour?: number
      enabled: boolean
      pricingConfigs?: Array<{
        id?: string
        periodType: string
        enabled: boolean
        priceInCents: number
        mode?: string | null
      }>
    }>
  }
}

// ============================================
// INITIAL STATE
// ============================================

const createInitialState = (): PeriodConfigState => ({
  globalPricingMode: 'simple',
  globalSimplePrice: 0,
  globalSimplePricePeriodType: RentalPeriodType.Day,
  globalSimpleMinDuration: null,
  globalSimpleMaxDuration: null,
  globalSimpleMinQuantityPerUser: null,
  globalSimpleMaxQuantityPerUser: null,
  globalMinBookingDelay: null,
  globalMaxBookingDelay: null,
  globalConfig: createEmptyPeriodConfig(),
  globalAvailabilityScope: 'MEMBER_ONLY',
  globalPricingId: null,
  communityOverrides: {},
  selectedCommunities: {},
  expandedCommunities: {},
  dirtyPrices: {},
  globalValidationErrors: [],
  communityValidationErrors: {},
  initialized: false,
})

// ============================================
// STORE CREATION
// ============================================

export const usePeriodConfigStore = create<
  PeriodConfigState & PeriodConfigActions
>()(
  immer((set, get) => ({
    ...createInitialState(),

    // ==========================================
    // INITIALIZATION
    // ==========================================

    initializeFromMaterial: (data) => {
      set((state) => {
        // Fresh load for this material: avoid stale circle keys from a previous one
        state.selectedCommunities = {}
        state.expandedCommunities = {}
        state.dirtyPrices = {}
        state.communityValidationErrors = {}
        // Critical: global pricing id must never leak across materials (otherwise updateMaterial
        // could send another material's MaterialPricing IRI and the row would be reassigned in DB).
        state.globalPricingId = null

        // Parse pricings collection - find global pricing (no circle) and community pricings (with circle)
        const pricings = data.pricings?.edges || []

        // Find global pricing (the one without circle)
        const globalPricingNode = pricings.find(
          (edge) => edge?.node && !edge.node.circle
        )?.node

        if (globalPricingNode) {
          const globalPricing = globalPricingNode
          // Store the global pricing ID
          state.globalPricingId = globalPricing.id || null
          // Determine global pricing mode
          state.globalPricingMode =
            globalPricing.pricingMode === 'MULTI_PERIOD' ? 'periods' : 'simple'
          // Determine global availability scope
          state.globalAvailabilityScope =
            (globalPricing.availabilityScope as AvailabilityScope | null) ??
            'MEMBER_ONLY'
          state.globalConfig.defaultPeriodType = globalPricing.defaultPeriodType
            ? normalizePeriodType(globalPricing.defaultPeriodType)
            : null
          state.globalConfig.minDuration = globalPricing.minDuration ?? null
          state.globalConfig.maxDuration = globalPricing.maxDuration ?? null
          state.globalConfig.dayAmplitude = {
            startHour: (globalPricing as any).dayAmplitudeStartHour ?? null,
            endHour: (globalPricing as any).dayAmplitudeEndHour ?? null,
          }

          // Also set simple min/max duration if in simple mode
          // These are used by the simple mode UI
          if (state.globalPricingMode === 'simple') {
            state.globalSimpleMinDuration = globalPricing.minDuration ?? null
            state.globalSimpleMaxDuration = globalPricing.maxDuration ?? null
          }
          // Quantity per user limits (COM-173) — applies regardless of pricing mode
          state.globalSimpleMinQuantityPerUser =
            globalPricing.minQuantityPerUser ?? null
          state.globalSimpleMaxQuantityPerUser =
            globalPricing.maxQuantityPerUser ?? null
          // Advance-booking delay limits (COM-194) — applies regardless of pricing mode
          state.globalMinBookingDelay = globalPricing.minBookingDelay ?? null
          state.globalMaxBookingDelay = globalPricing.maxBookingDelay ?? null

          // Build periods from pricingConfigs
          const pricingConfigs = globalPricing.pricingConfigs?.edges || []

          // Initialize all period types
          state.globalConfig.periods = ALL_PERIOD_TYPES.map((periodType) => {
            // Find matching config from pricingConfigs
            const config = pricingConfigs.find(
              (edge) =>
                edge?.node?.periodType &&
                normalizePeriodType(edge.node.periodType) === periodType
            )?.node

            if (config) {
              // Parse mode for weekend/week periods
              let weekMode: WeekMode | null = null
              let weekendMode: WeekendMode | null = null

              if (periodType === RentalPeriodType.Weekend && config.mode) {
                weekendMode = config.mode as WeekendMode
              } else if (periodType === RentalPeriodType.Week && config.mode) {
                weekMode = config.mode as WeekMode
              }

              return {
                periodType,
                enabled: config.enabled ?? false,
                priceInCents: config.priceInCents ?? null,
                priceInEuros:
                  config.priceInCents !== null &&
                  config.priceInCents !== undefined
                    ? config.priceInCents / 100
                    : null,
                weekMode:
                  periodType === RentalPeriodType.Week && !weekMode
                    ? WeekMode.MonFri
                    : weekMode,
                weekendMode:
                  periodType === RentalPeriodType.Weekend && !weekendMode
                    ? WeekendMode.FullOnly
                    : weekendMode,
                id: config.id,
              }
            }

            // Default values for period types not in pricingConfigs
            return {
              periodType,
              enabled: false,
              priceInCents: null,
              priceInEuros: null,
              weekMode:
                periodType === RentalPeriodType.Week ? WeekMode.MonFri : null,
              weekendMode:
                periodType === RentalPeriodType.Weekend
                  ? WeekendMode.FullOnly
                  : null,
            }
          })

          // For simple mode, set simplePrice from the default period
          if (
            state.globalPricingMode === 'simple' &&
            globalPricing.defaultPeriodType
          ) {
            const period = state.globalConfig.periods.find(
              (p) =>
                p.periodType ===
                normalizePeriodType(globalPricing.defaultPeriodType!)
            )
            if (
              period &&
              period.priceInEuros !== null &&
              period.priceInEuros !== undefined
            ) {
              state.globalSimplePrice = period.priceInEuros
              state.globalSimplePricePeriodType = period.periodType
            }
          }
        } else {
          // Fallback: no globalPricing, use default values
          state.globalPricingMode = 'simple'
          state.globalSimplePricePeriodType = RentalPeriodType.Day
          state.globalSimplePrice = 0

          // Initialize with empty periods
          state.globalConfig.periods = ALL_PERIOD_TYPES.map((periodType) => ({
            periodType,
            enabled: false,
            priceInCents: null,
            priceInEuros: null,
            weekMode:
              periodType === RentalPeriodType.Week ? WeekMode.MonFri : null,
            weekendMode:
              periodType === RentalPeriodType.Weekend
                ? WeekendMode.FullOnly
                : null,
          }))
        }

        // Parse community pricings (the ones with circle)
        const communityPricingsMap = new Map<string, CommunityPeriodOverride>()

        pricings.forEach((edge) => {
          const node = edge?.node
          // Skip if no circle (that's the global pricing, already processed) or not enabled
          if (!node?.circle?.id || !node.enabled) return

          const circleId = node.circle.id

          // First, add to selectedCommunities (enabled for sharing)
          // Store the pricing ID even if there's no override
          state.selectedCommunities[circleId] = {
            slug: node.circle.slug || '',
            name: node.circle.name || '',
            pricingId: node.id || null,
          }

          // Check if there's an actual pricing override
          // If pricingMode is UNIQUE but defaultPeriodType is null, it means no override
          const hasOverride =
            node.pricingMode === 'MULTI_PERIOD' ||
            (node.pricingMode === 'UNIQUE' && node.defaultPeriodType !== null)

          // Only create an override if there's actual custom pricing
          if (!hasOverride) return

          const uiPricingMode =
            node.pricingMode === 'MULTI_PERIOD' ? 'periods' : 'simple'

          const override: CommunityPeriodOverride = {
            communityId: circleId,
            communitySlug: node.circle.slug,
            communityName: node.circle.name,
            pricingMode: uiPricingMode,
            simplePrice: 0,
            config: createEmptyPeriodConfig(),
            pricingId: node.id || null, // Store the MaterialPricing ID
            availabilityScope:
              (node.availabilityScope as AvailabilityScope | null) ?? null,
          }

          override.config.defaultPeriodType = node.defaultPeriodType
            ? normalizePeriodType(node.defaultPeriodType)
            : null
          override.config.minDuration = node.minDuration ?? null
          override.config.maxDuration = node.maxDuration ?? null
          override.simpleMinQuantityPerUser =
            (node as any).minQuantityPerUser ?? null
          override.simpleMaxQuantityPerUser =
            (node as any).maxQuantityPerUser ?? null
          override.minBookingDelay = node.minBookingDelay ?? null
          override.maxBookingDelay = node.maxBookingDelay ?? null
          override.config.dayAmplitude = {
            startHour: (node as any).dayAmplitudeStartHour ?? null,
            endHour: (node as any).dayAmplitudeEndHour ?? null,
          }

          // Build periods from pricingConfigs
          const pricingConfigs = node.pricingConfigs?.edges || []

          override.config.periods = ALL_PERIOD_TYPES.map((periodType) => {
            // Find matching config from pricingConfigs
            const config = pricingConfigs.find(
              (edge) =>
                edge?.node?.periodType &&
                normalizePeriodType(edge.node.periodType) === periodType
            )?.node

            if (config) {
              // Parse mode for weekend/week periods
              let weekMode: WeekMode | null = null
              let weekendMode: WeekendMode | null = null

              if (periodType === RentalPeriodType.Weekend && config.mode) {
                weekendMode = config.mode as WeekendMode
              } else if (periodType === RentalPeriodType.Week && config.mode) {
                weekMode = config.mode as WeekMode
              }

              return {
                periodType,
                enabled: config.enabled ?? false,
                priceInCents: config.priceInCents ?? null,
                priceInEuros:
                  config.priceInCents !== null &&
                  config.priceInCents !== undefined
                    ? config.priceInCents / 100
                    : null,
                weekMode:
                  periodType === RentalPeriodType.Week && !weekMode
                    ? WeekMode.MonFri
                    : weekMode,
                weekendMode:
                  periodType === RentalPeriodType.Weekend && !weekendMode
                    ? WeekendMode.FullOnly
                    : weekendMode,
                id: config.id,
              }
            }

            // Default values for period types not in pricingConfigs
            return {
              periodType,
              enabled: false,
              priceInCents: null,
              priceInEuros: null,
              weekMode:
                periodType === RentalPeriodType.Week ? WeekMode.MonFri : null,
              weekendMode:
                periodType === RentalPeriodType.Weekend
                  ? WeekendMode.FullOnly
                  : null,
            }
          })

          // For simple mode, set simplePrice from the default period
          if (uiPricingMode === 'simple' && node.defaultPeriodType) {
            const period = override.config.periods.find(
              (p) =>
                p.periodType === normalizePeriodType(node.defaultPeriodType!)
            )
            if (
              period &&
              period.priceInEuros !== null &&
              period.priceInEuros !== undefined
            ) {
              override.simplePrice = period.priceInEuros
            }
          }

          communityPricingsMap.set(circleId, override)
        })

        state.communityOverrides = Object.fromEntries(communityPricingsMap)

        state.globalValidationErrors = validatePeriodConfig(state.globalConfig)
        state.initialized = true
      })
    },

    reset: () => {
      set(createInitialState())
    },

    // ==========================================
    // GLOBAL CONFIGURATION ACTIONS
    // ==========================================

    setGlobalPricingMode: (mode) => {
      set((state) => {
        state.globalPricingMode = mode

        // When switching to periods mode, clear defaultPeriodType
        // (not needed in periods mode, each period has its own price)
        if (mode === 'periods') {
          state.globalConfig.defaultPeriodType = null
        }
      })
    },

    setGlobalSimplePrice: (price) => {
      set((state) => {
        state.globalSimplePrice = price

        // Sync with the corresponding period in globalConfig
        const period = state.globalConfig.periods.find(
          (p) => p.periodType === state.globalSimplePricePeriodType
        )
        if (period) {
          period.priceInEuros = price
          period.priceInCents = eurosToCents(price)
          period.enabled = true
        }
      })
    },

    setGlobalSimplePricePeriodType: (periodType) => {
      set((state) => {
        const oldPeriodType = state.globalSimplePricePeriodType
        state.globalSimplePricePeriodType = periodType

        // When in simple mode, disable old period and enable new one
        if (state.globalPricingMode === 'simple') {
          // Disable old period
          const oldPeriod = state.globalConfig.periods.find(
            (p) => p.periodType === oldPeriodType
          )
          if (oldPeriod) {
            oldPeriod.enabled = false
            oldPeriod.priceInCents = null
            oldPeriod.priceInEuros = null
          }

          // Enable and set price on new period
          const newPeriod = state.globalConfig.periods.find(
            (p) => p.periodType === periodType
          )
          if (newPeriod) {
            newPeriod.enabled = true
            newPeriod.priceInEuros = state.globalSimplePrice
            newPeriod.priceInCents = eurosToCents(state.globalSimplePrice)
          }
        }

        // Update defaultPeriodType
        state.globalConfig.defaultPeriodType = periodType
      })
    },

    setGlobalSimpleMinDuration: (value) => {
      set((state) => {
        state.globalSimpleMinDuration = value
      })
    },

    setGlobalSimpleMaxDuration: (value) => {
      set((state) => {
        state.globalSimpleMaxDuration = value
      })
    },

    setGlobalSimpleMinQuantityPerUser: (value) => {
      set((state) => {
        state.globalSimpleMinQuantityPerUser = value
      })
    },

    setGlobalSimpleMaxQuantityPerUser: (value) => {
      set((state) => {
        state.globalSimpleMaxQuantityPerUser = value
      })
    },

    setGlobalMinBookingDelay: (value) => {
      set((state) => {
        state.globalMinBookingDelay = value
      })
    },

    setGlobalMaxBookingDelay: (value) => {
      set((state) => {
        state.globalMaxBookingDelay = value
      })
    },

    setGlobalDefaultPeriod: (periodType) => {
      set((state) => {
        state.globalConfig.defaultPeriodType = periodType
        state.globalValidationErrors = validatePeriodConfig(state.globalConfig)
      })
    },

    setGlobalMinDuration: (value) => {
      set((state) => {
        state.globalConfig.minDuration = value
        state.globalValidationErrors = validatePeriodConfig(state.globalConfig)
      })
    },

    setGlobalMinDurationUnit: (unit) => {
      set((state) => {
        state.globalConfig.minDurationUnit = unit
      })
    },

    setGlobalMaxDuration: (value) => {
      set((state) => {
        state.globalConfig.maxDuration = value
        state.globalValidationErrors = validatePeriodConfig(state.globalConfig)
      })
    },

    setGlobalMaxDurationUnit: (unit) => {
      set((state) => {
        state.globalConfig.maxDurationUnit = unit
      })
    },

    toggleGlobalPeriod: (periodType, enabled) => {
      set((state) => {
        const period = state.globalConfig.periods.find(
          (p) => p.periodType === periodType
        )
        if (period) {
          period.enabled = enabled

          // Set default modes when enabling
          if (enabled) {
            if (
              periodType === RentalPeriodType.Weekend &&
              !period.weekendMode
            ) {
              period.weekendMode = WeekendMode.FullOnly
            }
            if (periodType === RentalPeriodType.Week && !period.weekMode) {
              period.weekMode = WeekMode.MonFri
            }

            // Apply price suggestion if not dirty and no price set
            const dirtyKey = String(periodType)
            const isDirty = state.dirtyPrices[dirtyKey]

            if (shouldApplySuggestion(isDirty, period.priceInEuros)) {
              const weekPeriod = state.globalConfig.periods.find(
                (p) => p.periodType === RentalPeriodType.Week
              )
              const suggestedPrice = getSuggestedPriceForPeriod(
                state.globalConfig,
                periodType,
                state.globalSimplePrice,
                state.globalSimplePricePeriodType, // Pass the actual period type of the simple price
                weekPeriod?.weekMode
              )
              if (suggestedPrice !== null) {
                period.priceInEuros = suggestedPrice
                period.priceInCents = eurosToCents(suggestedPrice)
              }
            }
          }

          // If disabling the default period, clear it
          if (!enabled && state.globalConfig.defaultPeriodType === periodType) {
            state.globalConfig.defaultPeriodType = null
          }
        }
        state.globalValidationErrors = validatePeriodConfig(state.globalConfig)
      })
    },

    setGlobalPeriodPrice: (periodType, priceInEuros, markDirty = true) => {
      set((state) => {
        const period = state.globalConfig.periods.find(
          (p) => p.periodType === periodType
        )
        if (period) {
          period.priceInEuros = priceInEuros
          period.priceInCents =
            priceInEuros !== null ? eurosToCents(priceInEuros) : null

          // Mark as dirty if user manually changed it
          if (markDirty) {
            state.dirtyPrices[String(periodType)] = true
          }
        }
        state.globalValidationErrors = validatePeriodConfig(state.globalConfig)
      })
    },

    setGlobalWeekendMode: (mode) => {
      set((state) => {
        const period = state.globalConfig.periods.find(
          (p) => p.periodType === RentalPeriodType.Weekend
        )
        if (period) {
          period.weekendMode = mode
        }
        state.globalValidationErrors = validatePeriodConfig(state.globalConfig)
      })
    },

    setGlobalWeekMode: (mode) => {
      set((state) => {
        const period = state.globalConfig.periods.find(
          (p) => p.periodType === RentalPeriodType.Week
        )
        if (period) {
          const previousMode = period.weekMode
          period.weekMode = mode

          // Recalculate suggested price if mode changed and not dirty
          const dirtyKey = String(RentalPeriodType.Week)
          const isDirty = state.dirtyPrices[dirtyKey]

          if (!isDirty && previousMode !== mode && period.enabled) {
            // Find a reference price (day price or global simple price)
            const dayPeriod = state.globalConfig.periods.find(
              (p) =>
                p.periodType === RentalPeriodType.Day &&
                p.enabled &&
                p.priceInEuros
            )
            const referencePrice =
              dayPeriod?.priceInEuros ?? state.globalSimplePrice

            if (referencePrice > 0) {
              const suggestedPrice = calculateSuggestedPrice(
                RentalPeriodType.Week,
                referencePrice,
                RentalPeriodType.Day,
                mode
              )
              period.priceInEuros = suggestedPrice
              period.priceInCents = eurosToCents(suggestedPrice)
            }
          }
        }
        state.globalValidationErrors = validatePeriodConfig(state.globalConfig)
      })
    },

    setGlobalDayAmplitude: (amplitude) => {
      set((state) => {
        state.globalConfig.dayAmplitude = amplitude
      })
    },

    setGlobalAvailabilityScope: (scope) => {
      set((state) => {
        state.globalAvailabilityScope = scope
      })
    },

    // ==========================================
    // COMMUNITY OVERRIDE ACTIONS
    // ==========================================

    createCommunityOverride: (communityId, communitySlug, communityName) => {
      set((state) => {
        if (!state.communityOverrides[communityId]) {
          // Create base override
          const override = createEmptyCommunityOverride(
            communityId,
            communitySlug,
            communityName
          )

          // Pre-fill with global configuration - keep same pricing mode as global
          if (state.globalPricingMode === 'periods') {
            // Copy global period config
            override.pricingMode = 'periods'
            override.simplePrice = state.globalSimplePrice
            override.config = {
              defaultPeriodType: state.globalConfig.defaultPeriodType,
              minDuration: state.globalConfig.minDuration,
              minDurationUnit: state.globalConfig.minDurationUnit,
              maxDuration: state.globalConfig.maxDuration,
              maxDurationUnit: state.globalConfig.maxDurationUnit,
              dayAmplitude: { ...state.globalConfig.dayAmplitude },
              // Deep copy periods
              periods: state.globalConfig.periods.map((p) => ({
                ...p,
                id: undefined, // Clear ID for new periods
              })),
            }
          } else {
            // Keep simple pricing mode - mirror the global config
            override.pricingMode = 'simple'
            override.simplePrice = state.globalSimplePrice
            override.config = {
              defaultPeriodType: state.globalSimplePricePeriodType,
              minDuration: state.globalSimpleMinDuration,
              minDurationUnit: 'DAY',
              maxDuration: state.globalSimpleMaxDuration,
              maxDurationUnit: 'DAY',
              dayAmplitude: { ...state.globalConfig.dayAmplitude },
              periods: ALL_PERIOD_TYPES.map((periodType) => ({
                periodType,
                enabled: periodType === state.globalSimplePricePeriodType,
                priceInCents:
                  periodType === state.globalSimplePricePeriodType
                    ? eurosToCents(state.globalSimplePrice)
                    : null,
                priceInEuros:
                  periodType === state.globalSimplePricePeriodType
                    ? state.globalSimplePrice
                    : null,
                weekMode:
                  periodType === RentalPeriodType.Week ? WeekMode.MonFri : null,
                weekendMode:
                  periodType === RentalPeriodType.Weekend
                    ? WeekendMode.FullOnly
                    : null,
              })),
            }
          }

          // Pre-fill quantity limits from global config
          override.simpleMinQuantityPerUser =
            state.globalSimpleMinQuantityPerUser
          override.simpleMaxQuantityPerUser =
            state.globalSimpleMaxQuantityPerUser

          // Pre-fill booking delay limits from global config
          override.minBookingDelay = state.globalMinBookingDelay
          override.maxBookingDelay = state.globalMaxBookingDelay

          state.communityOverrides[communityId] = override
          state.communityValidationErrors[communityId] = validatePeriodConfig(
            override.config
          )
        }
        state.expandedCommunities[communityId] = true
      })
    },

    removeCommunityOverride: (communityId) => {
      set((state) => {
        delete state.communityOverrides[communityId]
        delete state.communityValidationErrors[communityId]
        delete state.expandedCommunities[communityId]
      })
    },

    setCommunityPricingMode: (communityId, mode) => {
      set((state) => {
        const override = state.communityOverrides[communityId]
        if (override) {
          override.pricingMode = mode

          // When switching to periods mode, clear defaultPeriodType
          // (not needed in periods mode, each period has its own price)
          if (mode === 'periods') {
            override.config.defaultPeriodType = null
          }
        }
      })
    },

    setCommunitySimplePrice: (communityId, price) => {
      set((state) => {
        const override = state.communityOverrides[communityId]
        if (override) {
          override.simplePrice = price
          // Also update the price in the default period and enable it
          // When in simple mode, there should be one enabled period matching the default period type
          const defaultPeriodType = override.config.defaultPeriodType
          if (defaultPeriodType) {
            const period = override.config.periods.find(
              (p) => p.periodType === defaultPeriodType
            )
            if (period) {
              period.priceInEuros = price
              period.priceInCents = eurosToCents(price)
              period.enabled = true // Ensure the period is enabled
            }
          }
        }
      })
    },

    setCommunityDefaultPeriod: (communityId, periodType) => {
      set((state) => {
        const override = state.communityOverrides[communityId]
        if (override) {
          override.config.defaultPeriodType = periodType
          state.communityValidationErrors[communityId] = validatePeriodConfig(
            override.config
          )
        }
      })
    },

    setCommunityMinDuration: (communityId, value) => {
      set((state) => {
        const override = state.communityOverrides[communityId]
        if (override) {
          override.config.minDuration = value
          state.communityValidationErrors[communityId] = validatePeriodConfig(
            override.config
          )
        }
      })
    },

    setCommunityMinDurationUnit: (communityId, unit) => {
      set((state) => {
        const override = state.communityOverrides[communityId]
        if (override) {
          override.config.minDurationUnit = unit
        }
      })
    },

    setCommunityMaxDuration: (communityId, value) => {
      set((state) => {
        const override = state.communityOverrides[communityId]
        if (override) {
          override.config.maxDuration = value
          state.communityValidationErrors[communityId] = validatePeriodConfig(
            override.config
          )
        }
      })
    },

    setCommunityMaxDurationUnit: (communityId, unit) => {
      set((state) => {
        const override = state.communityOverrides[communityId]
        if (override) {
          override.config.maxDurationUnit = unit
        }
      })
    },

    setCommunityMinQuantityPerUser: (communityId, value) => {
      set((state) => {
        const override = state.communityOverrides[communityId]
        if (override) {
          override.simpleMinQuantityPerUser = value
        }
      })
    },

    setCommunityMaxQuantityPerUser: (communityId, value) => {
      set((state) => {
        const override = state.communityOverrides[communityId]
        if (override) {
          override.simpleMaxQuantityPerUser = value
        }
      })
    },

    setCommunityMinBookingDelay: (communityId, value) => {
      set((state) => {
        const override = state.communityOverrides[communityId]
        if (override) {
          override.minBookingDelay = value
        }
      })
    },

    setCommunityMaxBookingDelay: (communityId, value) => {
      set((state) => {
        const override = state.communityOverrides[communityId]
        if (override) {
          override.maxBookingDelay = value
        }
      })
    },

    toggleCommunityPeriod: (communityId, periodType, enabled) => {
      set((state) => {
        const override = state.communityOverrides[communityId]
        if (!override) return

        const period = override.config.periods.find(
          (p) => p.periodType === periodType
        )
        if (period) {
          period.enabled = enabled

          // Set default modes when enabling
          if (enabled) {
            if (
              periodType === RentalPeriodType.Weekend &&
              !period.weekendMode
            ) {
              period.weekendMode = WeekendMode.FullOnly
            }
            if (periodType === RentalPeriodType.Week && !period.weekMode) {
              period.weekMode = WeekMode.MonFri
            }

            // Apply price suggestion if not dirty and no price set
            const dirtyKey = `${communityId}:${String(periodType)}`
            const isDirty = state.dirtyPrices[dirtyKey]

            if (shouldApplySuggestion(isDirty, period.priceInEuros)) {
              const weekPeriod = override.config.periods.find(
                (p) => p.periodType === RentalPeriodType.Week
              )
              // Use community simple price or global price as fallback
              const fallbackPrice =
                override.simplePrice || state.globalSimplePrice
              // Use the global simple price period type as reference
              const suggestedPrice = getSuggestedPriceForPeriod(
                override.config,
                periodType,
                fallbackPrice,
                state.globalSimplePricePeriodType, // Pass the actual period type of the reference price
                weekPeriod?.weekMode
              )
              if (suggestedPrice !== null) {
                period.priceInEuros = suggestedPrice
                period.priceInCents = eurosToCents(suggestedPrice)
              }
            }
          }

          // If disabling the default period, clear it
          if (!enabled && override.config.defaultPeriodType === periodType) {
            override.config.defaultPeriodType = null
          }
        }
        state.communityValidationErrors[communityId] = validatePeriodConfig(
          override.config
        )
      })
    },

    setCommunityPeriodPrice: (
      communityId,
      periodType,
      priceInEuros,
      markDirty = true
    ) => {
      set((state) => {
        const override = state.communityOverrides[communityId]
        if (!override) return

        const period = override.config.periods.find(
          (p) => p.periodType === periodType
        )
        if (period) {
          period.priceInEuros = priceInEuros
          period.priceInCents =
            priceInEuros !== null ? eurosToCents(priceInEuros) : null

          // Mark as dirty if user manually changed it
          if (markDirty) {
            state.dirtyPrices[`${communityId}:${String(periodType)}`] = true
          }
        }
        state.communityValidationErrors[communityId] = validatePeriodConfig(
          override.config
        )
      })
    },

    setCommunityWeekendMode: (communityId, mode) => {
      set((state) => {
        const override = state.communityOverrides[communityId]
        if (!override) return

        const period = override.config.periods.find(
          (p) => p.periodType === RentalPeriodType.Weekend
        )
        if (period) {
          period.weekendMode = mode
        }
        state.communityValidationErrors[communityId] = validatePeriodConfig(
          override.config
        )
      })
    },

    setCommunityWeekMode: (communityId, mode) => {
      set((state) => {
        const override = state.communityOverrides[communityId]
        if (!override) return

        const period = override.config.periods.find(
          (p) => p.periodType === RentalPeriodType.Week
        )
        if (period) {
          period.weekMode = mode
        }
        state.communityValidationErrors[communityId] = validatePeriodConfig(
          override.config
        )
      })
    },

    setCommunityDayAmplitude: (communityId, amplitude) => {
      set((state) => {
        const override = state.communityOverrides[communityId]
        if (!override) return
        override.config.dayAmplitude = amplitude
      })
    },

    setCommunityAvailabilityScope: (communityId, scope) => {
      set((state) => {
        const override = state.communityOverrides[communityId]
        if (!override) return
        override.availabilityScope = scope
      })
    },

    // ==========================================
    // UI ACTIONS
    // ==========================================

    toggleCommunityExpanded: (communityId) => {
      set((state) => {
        if (state.expandedCommunities[communityId]) {
          delete state.expandedCommunities[communityId]
        } else {
          state.expandedCommunities[communityId] = true
        }
      })
    },

    setCommunityExpanded: (communityId, expanded) => {
      set((state) => {
        if (expanded) {
          state.expandedCommunities[communityId] = true
        } else {
          delete state.expandedCommunities[communityId]
        }
      })
    },

    // ==========================================
    // DIRTY TRACKING ACTIONS
    // ==========================================

    markPriceDirty: (periodType, communityId) => {
      set((state) => {
        const key = communityId
          ? `${communityId}:${String(periodType)}`
          : String(periodType)
        state.dirtyPrices[key] = true
      })
    },

    isPriceDirty: (periodType, communityId) => {
      const state = get()
      const key = communityId
        ? `${communityId}:${String(periodType)}`
        : String(periodType)
      return !!state.dirtyPrices[key]
    },

    clearDirtyPrices: () => {
      set((state) => {
        state.dirtyPrices = {}
      })
    },

    // ==========================================
    // SELECTORS
    // ==========================================

    getGlobalEnabledPeriods: () => {
      const state = get()
      return getEnabledPeriodTypes(state.globalConfig)
    },

    getCommunityConfig: (communityId) => {
      const state = get()
      return state.communityOverrides[communityId] || null
    },

    hasCommunityOverride: (communityId) => {
      const state = get()
      return communityId in state.communityOverrides
    },

    isCommunityExpanded: (communityId) => {
      const state = get()
      return !!state.expandedCommunities[communityId]
    },

    isCommunitySelected: (communityId) => {
      const state = get()
      return communityId in state.selectedCommunities
    },

    setSelectedCommunity: (communityId, slug, name, selected) => {
      set((state) => {
        if (selected) {
          // Preserve existing pricingId if the community was already selected
          const existing = state.selectedCommunities[communityId]
          state.selectedCommunities[communityId] = {
            slug,
            name,
            pricingId: existing?.pricingId || null,
          }
        } else {
          delete state.selectedCommunities[communityId]
        }
      })
    },

    clearSelectedCommunities: () => {
      set((state) => {
        state.selectedCommunities = {}
      })
    },

    /**
     * Get validation error for a specific period type
     * Used for local error display on period cards
     */
    getPeriodError: (periodType, communityId) => {
      const state = get()
      const errors = communityId
        ? state.communityValidationErrors[communityId] || []
        : state.globalValidationErrors

      return errors.find((e) => e.periodType === periodType) || null
    },

    /**
     * Get global validation errors that are not period-specific
     * (e.g., defaultPeriodNotEnabled, minGreaterThanMax)
     */
    getGlobalNonPeriodErrors: () => {
      const state = get()
      return state.globalValidationErrors.filter((e) => !e.periodType)
    },

    // ==========================================
    // API TRANSFORMATION
    // ==========================================

    toApiInput: () => {
      const state = get()

      const isPeriodsMode = state.globalPricingMode === 'periods'
      const apiPricingMode: 'MULTI_PERIOD' | 'UNIQUE' = isPeriodsMode
        ? 'MULTI_PERIOD'
        : 'UNIQUE'

      // Determine defaultPeriodType (only for simple mode)
      let defaultPeriodType: RentalPeriodType | null = null

      if (isPeriodsMode) {
        // In periods mode, defaultPeriodType is not needed (each period has its own price)
        defaultPeriodType = null
      } else {
        // In simple mode, use the selected period type
        defaultPeriodType = state.globalSimplePricePeriodType
      }

      // Build global pricing (no circle) - transform periods to pricingConfigs
      const globalPricingConfigs = state.globalConfig.periods
        .filter((p) => {
          if (isPeriodsMode) {
            return p.enabled && p.priceInCents !== null
          }
          // In simple mode, always keep the selected default period even if it
          // wasn't toggled on in the UI yet.
          return p.periodType === state.globalSimplePricePeriodType
        })
        .map((period) => {
          // Determine mode for weekend/week periods
          let mode: string | null = null
          if (
            period.periodType === RentalPeriodType.Weekend &&
            period.weekendMode
          ) {
            mode = period.weekendMode
          } else if (
            period.periodType === RentalPeriodType.Week &&
            period.weekMode
          ) {
            mode = period.weekMode
          }

          // In simple mode, price can be zero and the period may not have been
          // explicitly marked as enabled. Force an enabled pricing config and
          // fall back to the global simple price so the backend receives the
          // required default period.
          const priceInCents =
            period.priceInCents ?? eurosToCents(state.globalSimplePrice)

          return {
            id: period.id,
            periodType: normalizePeriodType(period.periodType),
            enabled: isPeriodsMode ? period.enabled : true,
            priceInCents,
            mode: mode || undefined,
          }
        })

      const globalPricing = {
        id: state.globalPricingId || undefined,
        pricingMode: apiPricingMode,
        availabilityScope: state.globalAvailabilityScope,
        defaultPeriodType: defaultPeriodType
          ? normalizePeriodType(defaultPeriodType).toLowerCase()
          : undefined,
        minDuration: isPeriodsMode
          ? (state.globalConfig.minDuration ?? undefined)
          : (state.globalSimpleMinDuration ?? undefined),
        maxDuration: isPeriodsMode
          ? (state.globalConfig.maxDuration ?? undefined)
          : (state.globalSimpleMaxDuration ?? undefined),
        minQuantityPerUser: state.globalSimpleMinQuantityPerUser ?? undefined,
        maxQuantityPerUser: state.globalSimpleMaxQuantityPerUser ?? undefined,
        // Explicit null (not undefined) so clearing the limit clears the DB value
        minBookingDelay: state.globalMinBookingDelay ?? null,
        maxBookingDelay: state.globalMaxBookingDelay ?? null,
        dayAmplitudeStartHour:
          state.globalConfig.dayAmplitude.startHour ?? undefined,
        dayAmplitudeEndHour:
          state.globalConfig.dayAmplitude.endHour ?? undefined,
        enabled: true,
        pricingConfigs:
          globalPricingConfigs.length > 0 ? globalPricingConfigs : undefined,
      }

      // Build pricings array - start with global pricing (no circle)
      const pricings: Array<{
        id?: string
        circle?: string
        pricingMode: 'UNIQUE' | 'MULTI_PERIOD' | 'INHERIT'
        availabilityScope?: AvailabilityScope
        defaultPeriodType?: string
        minDuration?: number
        maxDuration?: number
        minQuantityPerUser?: number
        maxQuantityPerUser?: number
        minBookingDelay?: number | null
        maxBookingDelay?: number | null
        dayAmplitudeStartHour?: number
        dayAmplitudeEndHour?: number
        enabled: boolean
        pricingConfigs?: Array<{
          id?: string
          periodType: string
          enabled: boolean
          priceInCents: number
          mode?: string | null
        }>
      }> = [globalPricing]

      // Add community pricings (with circle) - transform periods to pricingConfigs
      Object.values(state.communityOverrides).forEach((override) => {
        const overrideApiMode: 'MULTI_PERIOD' | 'UNIQUE' =
          override.pricingMode === 'periods' ? 'MULTI_PERIOD' : 'UNIQUE'

        // In periods mode, defaultPeriodType is not needed
        const communityDefaultPeriodType =
          override.pricingMode === 'simple' && override.config.defaultPeriodType
            ? normalizePeriodType(
                override.config.defaultPeriodType
              ).toLowerCase()
            : undefined

        // Transform periods to pricingConfigs
        // In simple mode, always include the default period if it has a price
        // In periods mode, include all enabled periods with prices
        const overridePricingConfigs = override.config.periods
          .filter((p) => {
            if (override.pricingMode === 'simple') {
              // In simple mode, include the default period if it has a price
              return (
                p.periodType === override.config.defaultPeriodType &&
                p.priceInCents !== null
              )
            } else {
              // In periods mode, include all enabled periods with prices
              return p.enabled && p.priceInCents !== null
            }
          })
          .map((period) => {
            // Determine mode for weekend/week periods
            let mode: string | null = null
            if (
              period.periodType === RentalPeriodType.Weekend &&
              period.weekendMode
            ) {
              mode = period.weekendMode
            } else if (
              period.periodType === RentalPeriodType.Week &&
              period.weekMode
            ) {
              mode = period.weekMode
            }

            return {
              id: period.id,
              periodType: normalizePeriodType(period.periodType),
              enabled: true, // Always enabled when included in pricingConfigs
              priceInCents: period.priceInCents!,
              mode: mode || undefined,
            }
          })

        pricings.push({
          id: override.pricingId || undefined,
          circle: override.communityId,
          pricingMode: overrideApiMode,
          availabilityScope: override.availabilityScope ?? undefined,
          defaultPeriodType: communityDefaultPeriodType,
          minDuration: override.config.minDuration ?? undefined,
          maxDuration: override.config.maxDuration ?? undefined,
          minQuantityPerUser: override.simpleMinQuantityPerUser ?? undefined,
          maxQuantityPerUser: override.simpleMaxQuantityPerUser ?? undefined,
          // Explicit null (not undefined) so clearing the limit clears the DB value
          minBookingDelay: override.minBookingDelay ?? null,
          maxBookingDelay: override.maxBookingDelay ?? null,
          dayAmplitudeStartHour:
            override.config.dayAmplitude?.startHour ?? undefined,
          dayAmplitudeEndHour:
            override.config.dayAmplitude?.endHour ?? undefined,
          enabled: true,
          pricingConfigs:
            overridePricingConfigs.length > 0
              ? overridePricingConfigs
              : undefined,
        })
      })

      // Add selected communities without overrides (they use global pricing)
      Object.entries(state.selectedCommunities).forEach(
        ([communityId, { slug, name, pricingId }]) => {
          // Skip if already has an override
          if (state.communityOverrides[communityId]) return

          // Add with INHERIT mode to use global pricing
          pricings.push({
            id: pricingId || undefined, // Include MaterialPricing ID if exists
            circle: communityId,
            pricingMode: 'INHERIT',
            enabled: true,
          })
        }
      )

      return {
        pricings,
      }
    },
  }))
)

// ============================================
// SELECTOR HOOKS
// ============================================

export const useGlobalPeriodConfig = () =>
  usePeriodConfigStore(
    useShallow((state) => ({
      pricingMode: state.globalPricingMode,
      simplePrice: state.globalSimplePrice,
      simplePricePeriodType: state.globalSimplePricePeriodType,
      simpleMinDuration: state.globalSimpleMinDuration,
      simpleMaxDuration: state.globalSimpleMaxDuration,
      simpleMinQuantityPerUser: state.globalSimpleMinQuantityPerUser,
      simpleMaxQuantityPerUser: state.globalSimpleMaxQuantityPerUser,
      minBookingDelay: state.globalMinBookingDelay,
      maxBookingDelay: state.globalMaxBookingDelay,
      config: state.globalConfig,
      availabilityScope: state.globalAvailabilityScope,
      validationErrors: state.globalValidationErrors,
    }))
  )

export const useCommunityOverrides = () =>
  usePeriodConfigStore(
    useShallow((state) => ({
      overrides: state.communityOverrides,
      expandedCommunities: state.expandedCommunities,
      validationErrors: state.communityValidationErrors,
    }))
  )

export const usePeriodConfigActions = () =>
  usePeriodConfigStore(
    useShallow((state) => ({
      // Global
      setGlobalPricingMode: state.setGlobalPricingMode,
      setGlobalSimplePrice: state.setGlobalSimplePrice,
      setGlobalSimplePricePeriodType: state.setGlobalSimplePricePeriodType,
      setGlobalSimpleMinDuration: state.setGlobalSimpleMinDuration,
      setGlobalSimpleMaxDuration: state.setGlobalSimpleMaxDuration,
      setGlobalSimpleMinQuantityPerUser:
        state.setGlobalSimpleMinQuantityPerUser,
      setGlobalSimpleMaxQuantityPerUser:
        state.setGlobalSimpleMaxQuantityPerUser,
      setGlobalMinBookingDelay: state.setGlobalMinBookingDelay,
      setGlobalMaxBookingDelay: state.setGlobalMaxBookingDelay,
      setGlobalDefaultPeriod: state.setGlobalDefaultPeriod,
      setGlobalMinDuration: state.setGlobalMinDuration,
      setGlobalMinDurationUnit: state.setGlobalMinDurationUnit,
      setGlobalMaxDuration: state.setGlobalMaxDuration,
      setGlobalMaxDurationUnit: state.setGlobalMaxDurationUnit,
      toggleGlobalPeriod: state.toggleGlobalPeriod,
      setGlobalPeriodPrice: state.setGlobalPeriodPrice,
      setGlobalWeekendMode: state.setGlobalWeekendMode,
      setGlobalWeekMode: state.setGlobalWeekMode,
      setGlobalDayAmplitude: state.setGlobalDayAmplitude,
      setGlobalAvailabilityScope: state.setGlobalAvailabilityScope,
      // Community
      createCommunityOverride: state.createCommunityOverride,
      removeCommunityOverride: state.removeCommunityOverride,
      setCommunityPricingMode: state.setCommunityPricingMode,
      setCommunitySimplePrice: state.setCommunitySimplePrice,
      setCommunityDefaultPeriod: state.setCommunityDefaultPeriod,
      setCommunityMinDuration: state.setCommunityMinDuration,
      setCommunityMinDurationUnit: state.setCommunityMinDurationUnit,
      setCommunityMaxDuration: state.setCommunityMaxDuration,
      setCommunityMaxDurationUnit: state.setCommunityMaxDurationUnit,
      setCommunityMinQuantityPerUser: state.setCommunityMinQuantityPerUser,
      setCommunityMaxQuantityPerUser: state.setCommunityMaxQuantityPerUser,
      setCommunityMinBookingDelay: state.setCommunityMinBookingDelay,
      setCommunityMaxBookingDelay: state.setCommunityMaxBookingDelay,
      toggleCommunityPeriod: state.toggleCommunityPeriod,
      setCommunityPeriodPrice: state.setCommunityPeriodPrice,
      setCommunityWeekendMode: state.setCommunityWeekendMode,
      setCommunityWeekMode: state.setCommunityWeekMode,
      setCommunityDayAmplitude: state.setCommunityDayAmplitude,
      setCommunityAvailabilityScope: state.setCommunityAvailabilityScope,
      // Dirty tracking
      markPriceDirty: state.markPriceDirty,
      isPriceDirty: state.isPriceDirty,
      clearDirtyPrices: state.clearDirtyPrices,
      // Selectors
      getPeriodError: state.getPeriodError,
      getGlobalNonPeriodErrors: state.getGlobalNonPeriodErrors,
      // Selected communities
      setSelectedCommunity: state.setSelectedCommunity,
      clearSelectedCommunities: state.clearSelectedCommunities,
      isCommunitySelected: state.isCommunitySelected,
      // UI
      toggleCommunityExpanded: state.toggleCommunityExpanded,
      setCommunityExpanded: state.setCommunityExpanded,
      // Lifecycle
      initializeFromMaterial: state.initializeFromMaterial,
      reset: state.reset,
      // API
      toApiInput: state.toApiInput,
    }))
  )
