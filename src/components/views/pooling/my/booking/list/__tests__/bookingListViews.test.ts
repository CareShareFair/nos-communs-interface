import { describe, expect, it } from 'vitest'

import { dayBounds, viewFilters } from '../bookingListViews'

const NOW = new Date(2026, 10, 20, 15, 30)

describe('dayBounds', () => {
  it('gives local midnight today and tomorrow as instants', () => {
    const { todayStart, tomorrowStart } = dayBounds(NOW)

    expect(new Date(todayStart).getTime()).toBe(
      new Date(2026, 10, 20).getTime()
    )
    expect(new Date(tomorrowStart).getTime()).toBe(
      new Date(2026, 10, 21).getTime()
    )
  })
})

describe('viewFilters', () => {
  it('delegates the four operational views to the server-side view filter', () => {
    expect(viewFilters('pickups', NOW)).toMatchObject({ view: 'pickups' })
    expect(viewFilters('upcoming', NOW)).toMatchObject({ view: 'upcoming' })
    expect(viewFilters('ongoing', NOW)).toMatchObject({ view: 'ongoing' })
    expect(viewFilters('late', NOW)).toMatchObject({ view: 'late' })
    expect(viewFilters('late', NOW).endDate).toBeUndefined()
  })

  it('keeps requests limited to bookings not handed over yet', () => {
    expect(viewFilters('requests', NOW).exists).toEqual([{ pickedUpAt: false }])
    expect(viewFilters('ongoing', NOW).view).toBe('ongoing')
  })

  it('shows the most recent finished bookings first, the others soonest first', () => {
    expect(viewFilters('finished', NOW).order).toEqual([
      { startDate: 'DESC' },
      { createdAt: 'DESC' },
    ])
    expect(viewFilters('all', NOW).order).toEqual([
      { startDate: 'ASC' },
      { createdAt: 'DESC' },
    ])
    expect(viewFilters('requests', NOW).statuses).toEqual([
      'pending',
      'counter_proposal',
    ])
  })
})
