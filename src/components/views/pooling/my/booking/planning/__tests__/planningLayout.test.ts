import { describe, expect, it } from 'vitest'

import {
  agendaOfDay,
  buildPlanning,
  type PlanningBooking,
  weekStart,
} from '../planningLayout'

const day = (d: number, h = 0) => new Date(2026, 10, d, h).toISOString()
const WINDOW = new Date(2026, 10, 16)

const booking = (
  id: string,
  material: string,
  start: number,
  end: number,
  extra: Partial<PlanningBooking> = {}
): PlanningBooking => ({
  id,
  status: 'confirmed',
  startDate: day(start),
  endDate: day(end),
  requestedQuantity: 1,
  material: { id: material, slug: material, name: material.toUpperCase() },
  ...extra,
})

describe('weekStart', () => {
  it('starts the window on the Monday', () => {
    expect(weekStart(new Date(2026, 10, 20)).getTime()).toBe(WINDOW.getTime())
  })
})

describe('buildPlanning', () => {
  it('stacks overlapping bookings of a material on separate lanes', () => {
    const rows = buildPlanning(
      [
        booking('a', 'drill', 16, 18),
        booking('b', 'drill', 17, 19),
        booking('c', 'drill', 20, 21),
        booking('d', 'saw', 22, 22),
      ],
      WINDOW,
      14
    )

    expect(rows.map((r) => r.name)).toEqual(['DRILL', 'SAW'])
    expect(
      rows[0].lanes.map((lane) => lane.map((bar) => bar.booking.id))
    ).toEqual([['a', 'c'], ['b']])
    expect(rows[1].lanes[0][0]).toMatchObject({ from: 6, to: 6 })
  })

  it('clips the bookings that run beyond the window', () => {
    const [row] = buildPlanning([booking('a', 'drill', 10, 18)], WINDOW, 7)

    expect(row.lanes[0][0]).toMatchObject({
      from: 0,
      to: 2,
      clippedStart: true,
      clippedEnd: false,
    })
  })

  it('leaves out the bookings outside the window', () => {
    expect(buildPlanning([booking('a', 'drill', 1, 3)], WINDOW, 7)).toEqual([])
  })

  it('unfolds active occurrences of a recurring booking into separate bars', () => {
    const series = booking('rec', 'drill', 16, 30, {
      occurrences: [
        {
          id: 'o1',
          position: 1,
          startDate: day(16),
          endDate: day(16),
          status: 'active',
        },
        {
          id: 'o2',
          position: 2,
          startDate: day(20),
          endDate: day(20),
          status: 'canceled',
        },
        {
          id: 'o3',
          position: 3,
          startDate: day(23),
          endDate: day(24),
          status: 'active',
        },
      ],
    })
    const [row] = buildPlanning([series], WINDOW, 14)

    expect(row.lanes).toHaveLength(1)
    expect(row.lanes[0].map((bar) => bar.occurrence?.id)).toEqual(['o1', 'o3'])
    expect(row.lanes[0][0]).toMatchObject({ from: 0, to: 0 })
    expect(row.lanes[0][1]).toMatchObject({ from: 7, to: 8 })
  })
})

describe('agendaOfDay', () => {
  it('tells the pickups, returns and requests of a day', () => {
    const today = new Date(2026, 10, 20)
    const agenda = agendaOfDay(
      [
        booking('out', 'drill', 20, 22),
        booking('in', 'saw', 15, 20, { pickedUpAt: day(15, 9) }),
        booking('ask', 'saw', 20, 21, { status: 'pending' }),
        booking('done', 'saw', 20, 21, { pickedUpAt: day(20, 9) }),
      ],
      today
    )

    expect(agenda.pickups.map((b) => b.id)).toEqual(['out'])
    expect(agenda.returns.map((b) => b.id)).toEqual(['in'])
    expect(agenda.requests.map((b) => b.id)).toEqual(['ask'])
  })
})
