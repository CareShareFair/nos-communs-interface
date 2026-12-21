import { describe, expect, it } from 'vitest'

import { accessoryRateForPickerCard } from '../accessoryRateForPickerCard'

describe('accessoryRateForPickerCard', () => {
  it('returns null when not an accessory option', () => {
    expect(
      accessoryRateForPickerCard(
        { materialOption: { __typename: 'MaterialOptionBasic' } },
        '2026-04-01',
        '2026-04-03'
      )
    ).toBeNull()
  })

  it('uses first period unit price when present', () => {
    expect(
      accessoryRateForPickerCard(
        {
          materialOption: { __typename: 'MaterialOptionAccessory' },
          accessoryBooking: {
            periods: [{ unitPriceInEuros: 4.5, periodType: 'weekend' }],
          },
        },
        '2026-04-01',
        '2026-04-03'
      )
    ).toEqual({ euros: 4.5, periodType: 'weekend' })
  })

  it('derives per-day rate from flat snapshot when no periods entry', () => {
    expect(
      accessoryRateForPickerCard(
        {
          materialOption: { __typename: 'MaterialOptionAccessory' },
          flatFeeCentsSnapshot: 1500,
          accessoryBooking: { periods: [] },
        },
        '2026-04-01T00:00:00Z',
        '2026-04-03T00:00:00Z'
      )
    ).toEqual({ euros: 5, periodType: 'day' })
  })

  it('returns null when snapshot missing or invalid', () => {
    expect(
      accessoryRateForPickerCard(
        {
          materialOption: { __typename: 'MaterialOptionAccessory' },
          accessoryBooking: { periods: [] },
        },
        '2026-04-01',
        '2026-04-03'
      )
    ).toBeNull()
  })
})
