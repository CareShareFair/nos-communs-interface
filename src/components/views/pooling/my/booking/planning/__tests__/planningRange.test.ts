import { describe, expect, it } from 'vitest'

import { addDays, dayIndex } from '../planningLayout'
import {
  EXTEND_DAYS,
  extendRange,
  initialRange,
  MAX_DAYS,
} from '../planningRange'

const TODAY = new Date(2026, 10, 18, 15) // a Wednesday

describe('planning range', () => {
  it('starts two weeks before the current week', () => {
    const range = initialRange(TODAY)
    expect(range.start).toEqual(new Date(2026, 10, 2))
    expect(range.days).toBe(84)
  })

  it('stays put while the view is far from both ends', () => {
    expect(extendRange(initialRange(TODAY), 30, 30)).toBeNull()
  })

  it('grows backward near the start, the view moving along', () => {
    const range = initialRange(TODAY)
    const next = extendRange(range, 3, 30)
    expect(next?.shift).toBe(EXTEND_DAYS)
    expect(next?.range.start).toEqual(addDays(range.start, -EXTEND_DAYS))
    expect(next?.range.days).toBe(range.days + EXTEND_DAYS)
  })

  it('grows forward near the end without moving the view', () => {
    const range = initialRange(TODAY)
    const next = extendRange(range, 60, 20)
    expect(next).toEqual({
      range: { start: range.start, days: range.days + EXTEND_DAYS },
      shift: 0,
    })
  })

  it('drops the far side beyond its largest size', () => {
    const range = { start: TODAY, days: MAX_DAYS }
    const forward = extendRange(range, MAX_DAYS - 20, 15)
    expect(forward?.range.days).toBe(MAX_DAYS)
    expect(forward?.shift).toBe(-EXTEND_DAYS)
    expect(dayIndex(TODAY, forward!.range.start)).toBe(EXTEND_DAYS)

    const backward = extendRange(range, 2, 15)
    expect(backward?.range.days).toBe(MAX_DAYS)
    expect(backward?.shift).toBe(EXTEND_DAYS)
  })
})
