import { describe, expect, it } from 'vitest'

/**
 * Pure logic extracted from AvailabilityPlanning for testability.
 * Computes per-day availability from bookings and total instance count.
 */
function computeDayAvailability(
  bookings: Array<{
    startDate: string
    endDate: string
    requestedQuantity: number
    periods?: Array<{ startDate: string; endDate: string }> | null
  }>,
  totalInstanceCount: number
): {
  bookedDays: Date[]
  dayAvailability: Map<string, { available: number; total: number }>
} {
  const bookedCountByDay = new Map<string, number>()

  const toKey = (date: Date): string => {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }

  const parseToLocalDate = (dateStr: string): Date => {
    const datePart = dateStr.split('T')[0]
    const [year, month, day] = datePart.split('-').map(Number)
    return new Date(year, month - 1, day)
  }

  const addBookingDays = (start: Date, end: Date, qty: number) => {
    const current = new Date(start)
    while (current <= end) {
      const key = toKey(current)
      bookedCountByDay.set(key, (bookedCountByDay.get(key) ?? 0) + qty)
      current.setDate(current.getDate() + 1)
    }
  }

  for (const booking of bookings) {
    const qty = booking.requestedQuantity ?? 1
    const hasPeriods = booking.periods && booking.periods.length > 0

    if (hasPeriods) {
      for (const period of booking.periods!) {
        addBookingDays(
          parseToLocalDate(period.startDate),
          parseToLocalDate(period.endDate),
          qty
        )
      }
    } else {
      addBookingDays(
        parseToLocalDate(booking.startDate),
        parseToLocalDate(booking.endDate),
        qty
      )
    }
  }

  const dayAvailability = new Map<
    string,
    { available: number; total: number }
  >()
  const bookedDays: Date[] = []

  for (const [key, booked] of bookedCountByDay) {
    const avail = Math.max(0, totalInstanceCount - booked)
    dayAvailability.set(key, { available: avail, total: totalInstanceCount })
    if (avail <= 0) {
      const [y, m, d] = key.split('-').map(Number)
      bookedDays.push(new Date(y, m - 1, d))
    }
  }

  return { bookedDays, dayAvailability }
}

describe('computeDayAvailability', () => {
  it('returns empty maps when there are no bookings', () => {
    const { bookedDays, dayAvailability } = computeDayAvailability([], 3)
    expect(bookedDays).toHaveLength(0)
    expect(dayAvailability.size).toBe(0)
  })

  it('marks a day as fully booked when all instances are reserved', () => {
    const { bookedDays, dayAvailability } = computeDayAvailability(
      [
        {
          startDate: '2026-04-10',
          endDate: '2026-04-10',
          requestedQuantity: 3,
        },
      ],
      3
    )

    expect(bookedDays).toHaveLength(1)
    expect(dayAvailability.get('2026-04-10')).toEqual({
      available: 0,
      total: 3,
    })
  })

  it('marks a day as partially booked when some instances remain', () => {
    const { bookedDays, dayAvailability } = computeDayAvailability(
      [
        {
          startDate: '2026-04-10',
          endDate: '2026-04-10',
          requestedQuantity: 1,
        },
      ],
      3
    )

    expect(bookedDays).toHaveLength(0)
    expect(dayAvailability.get('2026-04-10')).toEqual({
      available: 2,
      total: 3,
    })
  })

  it('aggregates multiple bookings on the same day', () => {
    const { bookedDays, dayAvailability } = computeDayAvailability(
      [
        {
          startDate: '2026-04-10',
          endDate: '2026-04-10',
          requestedQuantity: 1,
        },
        {
          startDate: '2026-04-10',
          endDate: '2026-04-10',
          requestedQuantity: 2,
        },
      ],
      3
    )

    expect(bookedDays).toHaveLength(1)
    expect(dayAvailability.get('2026-04-10')).toEqual({
      available: 0,
      total: 3,
    })
  })

  it('handles date ranges spanning multiple days', () => {
    const { dayAvailability } = computeDayAvailability(
      [
        {
          startDate: '2026-04-10',
          endDate: '2026-04-12',
          requestedQuantity: 2,
        },
      ],
      5
    )

    expect(dayAvailability.get('2026-04-10')).toEqual({
      available: 3,
      total: 5,
    })
    expect(dayAvailability.get('2026-04-11')).toEqual({
      available: 3,
      total: 5,
    })
    expect(dayAvailability.get('2026-04-12')).toEqual({
      available: 3,
      total: 5,
    })
  })

  it('uses periods when available instead of booking dates', () => {
    const { dayAvailability } = computeDayAvailability(
      [
        {
          startDate: '2026-04-10',
          endDate: '2026-04-15',
          requestedQuantity: 1,
          periods: [
            { startDate: '2026-04-10', endDate: '2026-04-11' },
            { startDate: '2026-04-14', endDate: '2026-04-15' },
          ],
        },
      ],
      3
    )

    // Days from periods
    expect(dayAvailability.get('2026-04-10')?.available).toBe(2)
    expect(dayAvailability.get('2026-04-11')?.available).toBe(2)
    expect(dayAvailability.get('2026-04-14')?.available).toBe(2)
    expect(dayAvailability.get('2026-04-15')?.available).toBe(2)

    // Days NOT in any period (gap in the middle)
    expect(dayAvailability.has('2026-04-12')).toBe(false)
    expect(dayAvailability.has('2026-04-13')).toBe(false)
  })

  it('clamps available count to 0 when overbooking occurs', () => {
    const { dayAvailability } = computeDayAvailability(
      [
        {
          startDate: '2026-04-10',
          endDate: '2026-04-10',
          requestedQuantity: 5,
        },
      ],
      3
    )

    expect(dayAvailability.get('2026-04-10')).toEqual({
      available: 0,
      total: 3,
    })
  })

  it('handles overlapping bookings correctly', () => {
    const { dayAvailability } = computeDayAvailability(
      [
        {
          startDate: '2026-04-10',
          endDate: '2026-04-12',
          requestedQuantity: 1,
        },
        {
          startDate: '2026-04-11',
          endDate: '2026-04-13',
          requestedQuantity: 1,
        },
      ],
      3
    )

    // April 10: only first booking
    expect(dayAvailability.get('2026-04-10')?.available).toBe(2)
    // April 11-12: both bookings overlap
    expect(dayAvailability.get('2026-04-11')?.available).toBe(1)
    expect(dayAvailability.get('2026-04-12')?.available).toBe(1)
    // April 13: only second booking
    expect(dayAvailability.get('2026-04-13')?.available).toBe(2)
  })

  it('works with single instance (non-instance-managed material)', () => {
    const { bookedDays, dayAvailability } = computeDayAvailability(
      [
        {
          startDate: '2026-04-10',
          endDate: '2026-04-10',
          requestedQuantity: 1,
        },
      ],
      1
    )

    expect(bookedDays).toHaveLength(1)
    expect(dayAvailability.get('2026-04-10')).toEqual({
      available: 0,
      total: 1,
    })
  })

  it('handles ISO datetime strings in dates', () => {
    const { dayAvailability } = computeDayAvailability(
      [
        {
          startDate: '2026-04-10T08:00:00+02:00',
          endDate: '2026-04-10T18:00:00+02:00',
          requestedQuantity: 1,
        },
      ],
      3
    )

    expect(dayAvailability.get('2026-04-10')).toEqual({
      available: 2,
      total: 3,
    })
  })
})
