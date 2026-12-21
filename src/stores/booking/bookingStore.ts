/**
 * Zustand Store: Booking
 *
 * Centralized state management for the booking flow.
 * Handles date selection, API estimation, and period breakdown.
 */

import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { useShallow } from 'zustand/react/shallow'

import type { BookingOptionSnapshot } from '@/domain/booking/bookingOptionSnapshots'
import { snapshotsFromBookingOptionsConnection } from '@/domain/booking/bookingOptionSnapshots'
import {
  AvailablePeriod,
  BookingConstraints,
  BookingPeriod,
  DateColorRange,
  parseAvailablePeriods,
  parseBookingPeriod,
  parseConstraints,
  periodsToColorRanges,
} from '@/domain/booking/types'

import {
  boundedSelectionQuantity,
  type InitialBookingSelection,
} from './initialSelection'

// ============================================
// STORE STATE TYPE
// ============================================

export interface BookingState {
  // Material context
  materialId: string | null
  communityId: string | null

  // Quantity (number of units to book, default 1)
  quantity: number

  // Date/time selection
  startDate: string | null
  endDate: string | null
  startTime: string | null
  endTime: string | null

  // Estimate result (from API)
  estimate: {
    id: string | null
    totalPriceInCents: number
    totalPriceInEuros: number
    periods: BookingPeriod[]
    status: string | null
    /** Options incluses dans le prix (sous-totaux issus de l’estimation). */
    optionSnapshots: BookingOptionSnapshot[]
  }

  // Constraints and available periods (from material or estimate)
  constraints: BookingConstraints | null
  availablePeriods: AvailablePeriod[]

  // Booked days (unavailable)
  bookedDays: Date[]

  // UI state
  loading: boolean
  error: string | null

  // Initialization flag
  initialized: boolean

  // Transient: set before triggering recurring booking success toast
  pendingRecurringLabel: string | null
}

// ============================================
// STORE ACTIONS TYPE
// ============================================

export interface BookingActions {
  // Initialization
  initializeFromMaterial: (data: {
    materialId: string
    communityId?: string
    quantity?: number
    bookedDays?: Date[]
    constraints?: BookingConstraints | null
    availablePeriods?: AvailablePeriod[]
    /** Dates and quantity to start from (search deep link); none → empty selection. */
    initialSelection?: InitialBookingSelection
  }) => void

  // Quantity
  setQuantity: (quantity: number) => void

  // Date/time selection
  setDates: (startDate: string | null, endDate: string | null) => void
  setTimes: (startTime: string | null, endTime: string | null) => void
  clearSelection: () => void

  // Estimate handling
  setEstimateResult: (data: {
    id?: string | null
    price?: number
    priceInEuros?: number
    periods?: unknown[]
    constraints?: unknown
    status?: string
    bookingOptions?: Parameters<typeof snapshotsFromBookingOptionsConnection>[0]
  }) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void

  // Reset
  reset: () => void

  // Recurring label
  setPendingRecurringLabel: (label: string | null) => void

  // Computed selectors (getters)
  getColorRanges: () => DateColorRange[]
  hasValidSelection: () => boolean
  canSubmit: () => boolean
}

// ============================================
// INITIAL STATE
// ============================================

const createInitialState = (): BookingState => ({
  materialId: null,
  communityId: null,
  quantity: 1,
  startDate: null,
  endDate: null,
  startTime: null,
  endTime: null,
  estimate: {
    id: null,
    totalPriceInCents: 0,
    totalPriceInEuros: 0,
    periods: [],
    status: null,
    optionSnapshots: [],
  },
  constraints: null,
  availablePeriods: [],
  bookedDays: [],
  loading: false,
  error: null,
  initialized: false,
  pendingRecurringLabel: null,
})

// ============================================
// STORE CREATION
// ============================================

export const useBookingStore = create<BookingState & BookingActions>()(
  immer((set, get) => ({
    ...createInitialState(),

    // ==========================================
    // INITIALIZATION
    // ==========================================

    initializeFromMaterial: (data) => {
      set((state) => {
        state.materialId = data.materialId
        state.communityId = data.communityId || null
        state.quantity = data.quantity ?? 1
        state.bookedDays = data.bookedDays || []
        state.constraints = data.constraints || null
        state.availablePeriods = data.availablePeriods || []
        state.initialized = true

        // Clear any previous selection
        state.startDate = null
        state.endDate = null
        state.startTime = null
        state.endTime = null
        state.estimate = {
          id: null,
          totalPriceInCents: 0,
          totalPriceInEuros: 0,
          periods: [],
          status: null,
          optionSnapshots: [],
        }
        state.error = null

        const selection = data.initialSelection
        if (selection?.startDate) {
          state.startDate = selection.startDate
          state.endDate = selection.endDate || selection.startDate
        }
        const selectedQuantity = selection
          ? boundedSelectionQuantity(selection)
          : null
        if (selectedQuantity !== null) {
          state.quantity = selectedQuantity
        }
      })
    },

    // ==========================================
    // QUANTITY
    // ==========================================

    setQuantity: (quantity) => {
      set((state) => {
        state.quantity = Math.max(1, quantity)
      })
    },

    // ==========================================
    // DATE/TIME SELECTION
    // ==========================================

    setDates: (startDate, endDate) => {
      set((state) => {
        state.startDate = startDate
        state.endDate = endDate
        // Clear error when dates change
        state.error = null
      })
    },

    setTimes: (startTime, endTime) => {
      set((state) => {
        state.startTime = startTime
        state.endTime = endTime
      })
    },

    clearSelection: () => {
      set((state) => {
        state.startDate = null
        state.endDate = null
        state.startTime = null
        state.endTime = null
        state.estimate = {
          id: null,
          totalPriceInCents: 0,
          totalPriceInEuros: 0,
          periods: [],
          status: null,
          optionSnapshots: [],
        }
        state.error = null
      })
    },

    // ==========================================
    // ESTIMATE HANDLING
    // ==========================================

    setEstimateResult: (data) => {
      set((state) => {
        state.estimate = {
          id: data.id || null,
          totalPriceInCents: data.price || 0,
          totalPriceInEuros: data.priceInEuros || 0,
          periods: Array.isArray(data.periods)
            ? data.periods
                .map((p) => parseBookingPeriod(p))
                .filter((p): p is BookingPeriod => p !== null)
            : [],
          status: data.status || null,
          optionSnapshots: snapshotsFromBookingOptionsConnection(
            data.bookingOptions
          ),
        }

        // Update constraints if provided (but keep availablePeriods from material)
        if (data.constraints) {
          state.constraints = parseConstraints(data.constraints)
        }
        // Note: availablePeriods should always come from material.userPricingPeriods
        // and should not be updated from estimate result

        state.loading = false
        state.error = null
      })
    },

    setLoading: (loading) => {
      set((state) => {
        state.loading = loading
      })
    },

    setError: (error) => {
      set((state) => {
        state.error = error
        if (error != null) {
          state.loading = false
        }
      })
    },

    // ==========================================
    // RESET
    // ==========================================

    reset: () => {
      set(createInitialState())
    },

    setPendingRecurringLabel: (label) => {
      set((state) => {
        state.pendingRecurringLabel = label
      })
    },

    // ==========================================
    // COMPUTED SELECTORS
    // ==========================================

    getColorRanges: () => {
      const state = get()
      return periodsToColorRanges(state.estimate.periods)
    },

    hasValidSelection: () => {
      const state = get()
      return !!(state.startDate && state.endDate)
    },

    canSubmit: () => {
      const state = get()
      return (
        state.estimate.id !== null &&
        state.estimate.periods.length > 0 &&
        !state.loading &&
        !state.error
      )
    },
  }))
)

// ============================================
// SELECTOR HOOKS
// ============================================

/**
 * Get booking estimate with loading/error state
 */
export const useBookingEstimate = () =>
  useBookingStore(
    useShallow((state) => ({
      estimate: state.estimate,
      loading: state.loading,
      error: state.error,
    }))
  )

/**
 * Get available periods (tariff grid)
 */
export const useAvailablePeriods = () =>
  useBookingStore(
    useShallow((state) => ({
      availablePeriods: state.availablePeriods,
    }))
  )

/**
 * Get booking constraints
 */
export const useBookingConstraints = () =>
  useBookingStore(
    useShallow((state) => ({
      constraints: state.constraints,
    }))
  )

/**
 * Get quantity
 */
export const useBookingQuantity = () =>
  useBookingStore(useShallow((state) => ({ quantity: state.quantity })))

/**
 * Get date/time selection
 */
export const useBookingSelection = () =>
  useBookingStore(
    useShallow((state) => ({
      startDate: state.startDate,
      endDate: state.endDate,
      startTime: state.startTime,
      endTime: state.endTime,
      bookedDays: state.bookedDays,
    }))
  )

/**
 * Get booking actions
 */
export const useBookingActions = () =>
  useBookingStore(
    useShallow((state) => ({
      initializeFromMaterial: state.initializeFromMaterial,
      setQuantity: state.setQuantity,
      setDates: state.setDates,
      setTimes: state.setTimes,
      clearSelection: state.clearSelection,
      setEstimateResult: state.setEstimateResult,
      setLoading: state.setLoading,
      setError: state.setError,
      reset: state.reset,
      getColorRanges: state.getColorRanges,
      hasValidSelection: state.hasValidSelection,
      canSubmit: state.canSubmit,
    }))
  )

/**
 * Get material context
 */
export const useBookingMaterial = () =>
  useBookingStore(
    useShallow((state) => ({
      materialId: state.materialId,
      communityId: state.communityId,
      initialized: state.initialized,
    }))
  )
