import { describe, expect, it } from 'vitest'

import {
  computeBookingMaterialOptionMinLineQuantity,
  computeBookingMaterialOptionQuantityCap,
} from './bookingMaterialOptionQuantityCap'

describe('computeBookingMaterialOptionQuantityCap', () => {
  it('uses 999 when max and stock are unset (legacy cap)', () => {
    expect(
      computeBookingMaterialOptionQuantityCap({
        requestedUnitCount: 3,
      })
    ).toBe(999)
  })

  it('applies maxQuantityPerBooking × requested units', () => {
    expect(
      computeBookingMaterialOptionQuantityCap({
        maxQuantityPerBooking: 2,
        requestedUnitCount: 4,
      })
    ).toBe(8)
  })

  it('caps by finite stock when lower than max line', () => {
    expect(
      computeBookingMaterialOptionQuantityCap({
        maxQuantityPerBooking: 5,
        stockQuantity: 7,
        requestedUnitCount: 2,
      })
    ).toBe(7)
  })

  it('treats null stock as no stock cap (only max applies)', () => {
    expect(
      computeBookingMaterialOptionQuantityCap({
        maxQuantityPerBooking: 2,
        stockQuantity: null,
        requestedUnitCount: 3,
      })
    ).toBe(6)
  })

  it('clamps negative stock input to zero for the cap', () => {
    expect(
      computeBookingMaterialOptionQuantityCap({
        maxQuantityPerBooking: 10,
        stockQuantity: -3,
        requestedUnitCount: 1,
      })
    ).toBe(0)
  })

  it('normalizes requested unit count to at least 1', () => {
    expect(
      computeBookingMaterialOptionQuantityCap({
        maxQuantityPerBooking: 2,
        requestedUnitCount: 0,
      })
    ).toBe(2)
  })

  it('caps at 1 when stock management is disabled (inclusion oui/non)', () => {
    expect(
      computeBookingMaterialOptionQuantityCap({
        hasStockManagement: false,
        maxQuantityPerBooking: 5,
        stockQuantity: 2,
        requestedUnitCount: 3,
      })
    ).toBe(1)
  })

  it('consumable allows unbounded stepper when beyond-projected enabled and no per-unit max', () => {
    expect(
      computeBookingMaterialOptionQuantityCap({
        consumable: true,
        allowBookingBeyondProjectedStock: true,
        maxQuantityPerBooking: null,
        stockQuantity: 5,
        requestedUnitCount: 2,
      })
    ).toBe(Number.MAX_SAFE_INTEGER)
  })

  it('consumable caps at per-unit max only when beyond-projected enabled', () => {
    expect(
      computeBookingMaterialOptionQuantityCap({
        consumable: true,
        allowBookingBeyondProjectedStock: true,
        maxQuantityPerBooking: 10,
        stockQuantity: 4,
        requestedUnitCount: 1,
      })
    ).toBe(10)
  })

  it('consumable caps at projected stock when beyond-projected disabled', () => {
    expect(
      computeBookingMaterialOptionQuantityCap({
        consumable: true,
        allowBookingBeyondProjectedStock: false,
        maxQuantityPerBooking: null,
        stockQuantity: 10,
        consumableOverlappingReserved: 3,
        requestedUnitCount: 1,
      })
    ).toBe(7)
  })

  it('consumable strict mode takes min of per-unit max and projected', () => {
    expect(
      computeBookingMaterialOptionQuantityCap({
        consumable: true,
        allowBookingBeyondProjectedStock: false,
        maxQuantityPerBooking: 10,
        stockQuantity: 10,
        consumableOverlappingReserved: 8,
        requestedUnitCount: 1,
      })
    ).toBe(2)
  })

  it('basic finite option caps at projected stock minus overlapping reservations', () => {
    expect(
      computeBookingMaterialOptionQuantityCap({
        consumable: false,
        hasStockManagement: true,
        stockQuantity: 50,
        consumableOverlappingReserved: 43,
        requestedUnitCount: 1,
      })
    ).toBe(7)
  })
})

describe('computeBookingMaterialOptionMinLineQuantity', () => {
  it('multiplies per-unit min by requested units when stock management is on', () => {
    expect(
      computeBookingMaterialOptionMinLineQuantity({
        minQuantityPerBooking: 2,
        requestedUnitCount: 3,
        hasStockManagement: true,
      })
    ).toBe(6)
  })

  it('uses 0–1 line min when stock management is off', () => {
    expect(
      computeBookingMaterialOptionMinLineQuantity({
        minQuantityPerBooking: 1,
        requestedUnitCount: 5,
        hasStockManagement: false,
      })
    ).toBe(1)
    expect(
      computeBookingMaterialOptionMinLineQuantity({
        minQuantityPerBooking: 2,
        requestedUnitCount: 5,
        hasStockManagement: false,
      })
    ).toBe(1)
  })
})
