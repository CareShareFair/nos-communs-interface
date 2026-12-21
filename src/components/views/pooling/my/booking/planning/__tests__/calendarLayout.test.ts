import { describe, expect, it } from 'vitest'

import { buildCalendar, monthGrid } from '../calendarLayout'

const booking = (id: string, start: Date, end: Date) => ({
  id,
  status: 'confirmed',
  startDate: start.toISOString(),
  endDate: end.toISOString(),
  requestedQuantity: 1,
  material: { id: 'm', slug: 'm', name: 'Perceuse' },
})

describe('calendar layout', () => {
  it('covers a month with whole weeks starting on Monday', () => {
    // November 2026 starts on a Sunday: the grid starts on Monday 26 October.
    const { start, days } = monthGrid(2026, 10)
    expect(start).toEqual(new Date(2026, 9, 26))
    expect(days).toBe(42)
  })

  it('puts a pickup on its first day and the return on its last', () => {
    const days = buildCalendar(
      [booking('a', new Date(2026, 10, 4, 9), new Date(2026, 10, 6))],
      2026,
      10,
      'events'
    )
    const on = (d: number) =>
      days
        .find((day) => day.date.getTime() === new Date(2026, 10, d).getTime())
        ?.events.map((e) => e.kind)
    expect(on(4)).toEqual(['pickup'])
    expect(on(5)).toEqual([])
    expect(on(6)).toEqual(['return'])
  })

  it('shows a booking on every day it runs', () => {
    const days = buildCalendar(
      [booking('a', new Date(2026, 10, 4, 9), new Date(2026, 10, 6))],
      2026,
      10,
      'span'
    )
    const running = days.filter((day) => day.events.length > 0)
    expect(running.map((day) => day.date.getDate())).toEqual([4, 5, 6])
    expect(days.find((day) => !day.inMonth)?.date.getMonth()).toBe(9)
  })
})
