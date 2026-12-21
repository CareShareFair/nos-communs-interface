import { describe, expect, it, vi } from 'vitest'

import { MaterialOptionPricingType } from '@/graphql/api/generated'

import { bookingMaterialOptionPricingHint } from '../pricingHint'
import type { BookingMaterialOptionItem } from '../types'

const t = vi.fn((key: string, opts?: Record<string, unknown>) => {
  if (key === 'pooling.booking.addons.accessoryPeriodShort.day') return 'jour'
  if (key === 'pooling.booking.addons.pricingAccessoryPerUnitPerPeriod')
    return `acc:${opts?.amount}/${opts?.period}`
  if (key === 'pooling.booking.addons.pricingFlat')
    return `flat:${opts?.amount}`
  if (key === 'pooling.booking.addons.pricingPercent')
    return `pct:${opts?.percent}`
  return key
})

describe('bookingMaterialOptionPricingHint', () => {
  it('prefers accessory rate when set', () => {
    const n: BookingMaterialOptionItem = {
      id: '1',
      title: 'x',
      consumable: false,
      pricingType: MaterialOptionPricingType.Flat,
      flatFeeCents: 100,
      accessoryRateEuros: 2.5,
      accessoryRatePeriodType: 'day',
    }
    expect(bookingMaterialOptionPricingHint(n, t, 'fr')).toMatch(
      /^acc:2,50.*\/jour$/
    )
  })

  it('returns flat hint when no accessory rate', () => {
    const n: BookingMaterialOptionItem = {
      id: '1',
      title: 'x',
      consumable: false,
      pricingType: MaterialOptionPricingType.Flat,
      flatFeeCents: 500,
    }
    expect(bookingMaterialOptionPricingHint(n, t, 'fr')).toBe('flat:5.00')
  })

  it('returns percent hint for percent pricing', () => {
    const n: BookingMaterialOptionItem = {
      id: '1',
      title: 'x',
      consumable: false,
      pricingType: MaterialOptionPricingType.PercentOfBooking,
      percentOfBookingBps: 1250,
    }
    expect(bookingMaterialOptionPricingHint(n, t, 'fr')).toBe('pct:12.50')
  })

  it('returns null when nothing applies', () => {
    const n: BookingMaterialOptionItem = {
      id: '1',
      title: 'x',
      consumable: false,
      pricingType: MaterialOptionPricingType.Flat,
    }
    expect(bookingMaterialOptionPricingHint(n, t, 'fr')).toBeNull()
  })
})
