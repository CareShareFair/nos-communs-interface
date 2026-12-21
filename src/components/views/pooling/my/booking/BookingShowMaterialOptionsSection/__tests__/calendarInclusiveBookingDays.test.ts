import { describe, expect, it } from 'vitest'

import { calendarInclusiveBookingDays } from '../calendarInclusiveBookingDays'

describe('calendarInclusiveBookingDays', () => {
  it('counts inclusive calendar days', () => {
    expect(
      calendarInclusiveBookingDays(
        '2026-04-01T10:00:00Z',
        '2026-04-03T18:00:00Z'
      )
    ).toBe(3)
  })

  it('returns at least 1 for same day', () => {
    expect(
      calendarInclusiveBookingDays(
        '2026-04-01T08:00:00Z',
        '2026-04-01T20:00:00Z'
      )
    ).toBe(1)
  })
})
