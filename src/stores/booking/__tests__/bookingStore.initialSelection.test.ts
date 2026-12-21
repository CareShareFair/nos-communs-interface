import { beforeEach, describe, expect, it } from 'vitest'

import { useBookingStore } from '../bookingStore'
import { boundedSelectionQuantity } from '../initialSelection'

const store = () => useBookingStore.getState()

/** A store left dirty by a previous booking: initialisation must wipe it. */
const dirtyStore = () => {
  store().setDates('2026-03-02', '2026-03-04')
  store().setTimes('09:00', '12:00')
  store().setQuantity(7)
  store().setEstimateResult({
    id: 'estimate-1',
    price: 1200,
    priceInEuros: 12,
    periods: [],
    status: 'estimating',
  })
  store().setError('previous error')
}

describe('bookingStore.initializeFromMaterial', () => {
  beforeEach(() => {
    store().reset()
  })

  describe('without an initial selection (unchanged behaviour)', () => {
    it('clears the previous dates, times, estimate and error', () => {
      dirtyStore()

      store().initializeFromMaterial({ materialId: '/materials/a' })

      const state = store()
      expect(state.materialId).toBe('/materials/a')
      expect(state.communityId).toBeNull()
      expect(state.startDate).toBeNull()
      expect(state.endDate).toBeNull()
      expect(state.startTime).toBeNull()
      expect(state.endTime).toBeNull()
      expect(state.estimate).toEqual({
        id: null,
        totalPriceInCents: 0,
        totalPriceInEuros: 0,
        periods: [],
        status: null,
        optionSnapshots: [],
      })
      expect(state.error).toBeNull()
      expect(state.initialized).toBe(true)
    })

    it('starts at one unit unless a quantity is given', () => {
      dirtyStore()
      store().initializeFromMaterial({ materialId: '/materials/a' })
      expect(store().quantity).toBe(1)

      store().initializeFromMaterial({
        materialId: '/materials/a',
        quantity: 3,
      })
      expect(store().quantity).toBe(3)
    })

    it('keeps the community, constraints and periods it is given', () => {
      store().initializeFromMaterial({
        materialId: '/materials/a',
        communityId: '/circles/lvc',
        availablePeriods: [
          {
            periodType: 'day',
            priceInCents: 500,
            priceInEuros: 5,
            enabled: true,
          },
        ],
      })

      expect(store().communityId).toBe('/circles/lvc')
      expect(store().availablePeriods).toHaveLength(1)
      expect(store().constraints).toBeNull()
    })
  })

  describe('with an initial selection', () => {
    it('applies the dates and the quantity', () => {
      dirtyStore()

      store().initializeFromMaterial({
        materialId: '/materials/a',
        initialSelection: {
          startDate: '2026-06-14',
          endDate: '2026-06-15',
          quantity: 4,
          maxQuantity: 10,
        },
      })

      const state = store()
      expect(state.startDate).toBe('2026-06-14')
      expect(state.endDate).toBe('2026-06-15')
      expect(state.quantity).toBe(4)
      // Anything from the previous booking is still cleared.
      expect(state.startTime).toBeNull()
      expect(state.estimate.id).toBeNull()
      expect(state.error).toBeNull()
    })

    it('reads a missing end as a single day', () => {
      store().initializeFromMaterial({
        materialId: '/materials/a',
        initialSelection: { startDate: '2026-06-14' },
      })

      expect(store().startDate).toBe('2026-06-14')
      expect(store().endDate).toBe('2026-06-14')
    })

    it('ignores an end without a start', () => {
      store().initializeFromMaterial({
        materialId: '/materials/a',
        initialSelection: { endDate: '2026-06-14' },
      })

      expect(store().startDate).toBeNull()
      expect(store().endDate).toBeNull()
    })

    it('bounds the quantity by the stock and the pricing limits', () => {
      store().initializeFromMaterial({
        materialId: '/materials/a',
        initialSelection: { quantity: 40, maxQuantity: 12 },
      })
      expect(store().quantity).toBe(12)

      store().initializeFromMaterial({
        materialId: '/materials/a',
        initialSelection: { quantity: 1, minQuantity: 3, maxQuantity: 12 },
      })
      expect(store().quantity).toBe(3)
    })

    it('keeps the quantity given to the store when the selection has none', () => {
      store().initializeFromMaterial({
        materialId: '/materials/a',
        quantity: 1,
        initialSelection: { startDate: '2026-06-14', endDate: '2026-06-15' },
      })

      expect(store().quantity).toBe(1)
    })
  })
})

describe('boundedSelectionQuantity', () => {
  it('returns null without a quantity', () => {
    expect(boundedSelectionQuantity({})).toBeNull()
    expect(boundedSelectionQuantity({ quantity: Number.NaN })).toBeNull()
  })

  it('never goes under one unit', () => {
    expect(boundedSelectionQuantity({ quantity: 0 })).toBe(1)
    expect(boundedSelectionQuantity({ quantity: -4, minQuantity: 0 })).toBe(1)
  })

  it('caps at the maximum and lifts to the minimum', () => {
    expect(boundedSelectionQuantity({ quantity: 9, maxQuantity: 5 })).toBe(5)
    expect(boundedSelectionQuantity({ quantity: 2, minQuantity: 4 })).toBe(4)
  })

  it('lets the minimum win when the bounds cross', () => {
    expect(
      boundedSelectionQuantity({ quantity: 6, minQuantity: 4, maxQuantity: 2 })
    ).toBe(4)
  })
})
