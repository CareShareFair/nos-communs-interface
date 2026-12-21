import { describe, expect, it } from 'vitest'

import { computeSelectableWindow } from './bookingDelayWindow'

describe('computeSelectableWindow', () => {
  const today = new Date(2026, 6, 2) // 2026-07-02

  it('returns null bounds when no delay is configured', () => {
    expect(computeSelectableWindow(null, null, today)).toEqual({
      minSelectableDate: null,
      maxSelectableDate: null,
    })
  })

  it('computes the min bound from the min delay', () => {
    expect(computeSelectableWindow(4, null, today)).toEqual({
      minSelectableDate: '2026-07-06',
      maxSelectableDate: null,
    })
  })

  it('computes the max bound from the max delay', () => {
    expect(computeSelectableWindow(null, 30, today)).toEqual({
      minSelectableDate: null,
      maxSelectableDate: '2026-08-01',
    })
  })

  it('computes both bounds', () => {
    expect(computeSelectableWindow(4, 1095, today)).toEqual({
      minSelectableDate: '2026-07-06',
      maxSelectableDate: '2029-07-01',
    })
  })

  it('treats a zero min delay as today', () => {
    expect(computeSelectableWindow(0, null, today).minSelectableDate).toBe(
      '2026-07-02'
    )
  })

  it('crosses month boundaries correctly', () => {
    const endOfMonth = new Date(2026, 6, 30) // 2026-07-30
    expect(computeSelectableWindow(5, null, endOfMonth).minSelectableDate).toBe(
      '2026-08-04'
    )
  })

  it('ignores the time of day', () => {
    const lateEvening = new Date(2026, 6, 2, 23, 59)
    expect(
      computeSelectableWindow(1, null, lateEvening).minSelectableDate
    ).toBe('2026-07-03')
  })
})
