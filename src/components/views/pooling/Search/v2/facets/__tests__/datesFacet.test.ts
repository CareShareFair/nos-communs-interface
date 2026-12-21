import { describe, expect, it } from 'vitest'

import {
  formatDateRange,
  fromIsoDay,
  isThisWeekend,
  latestEnd,
  nextSevenDays,
  nextWeekend,
  rangeOf,
  sameDates,
  thisWeekend,
  toIsoDay,
} from '../datesFacet'

// Local dates: the facet works on the user's calendar days.
const wednesday = new Date(2026, 5, 10)
const saturday = new Date(2026, 5, 13)
const sunday = new Date(2026, 5, 14)

describe('toIsoDay / fromIsoDay', () => {
  it('writes the local day, whatever the time', () => {
    expect(toIsoDay(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })

  it('reads a day as the local midnight', () => {
    expect(fromIsoDay('2026-01-05')).toEqual(new Date(2026, 0, 5))
  })
})

describe('thisWeekend', () => {
  it('is the coming Saturday and Sunday on a weekday', () => {
    expect(thisWeekend(wednesday)).toEqual({
      from: '2026-06-13',
      to: '2026-06-14',
    })
  })

  it('starts today on a Saturday', () => {
    expect(thisWeekend(saturday)).toEqual({
      from: '2026-06-13',
      to: '2026-06-14',
    })
  })

  it('is today alone on a Sunday', () => {
    expect(thisWeekend(sunday)).toEqual({
      from: '2026-06-14',
      to: '2026-06-14',
    })
  })

  it('crosses a month end', () => {
    expect(thisWeekend(new Date(2026, 6, 30))).toEqual({
      from: '2026-08-01',
      to: '2026-08-02',
    })
  })

  it('tells when the dates are this weekend', () => {
    expect(
      isThisWeekend({ from: '2026-06-13', to: '2026-06-14' }, wednesday)
    ).toBe(true)
    expect(isThisWeekend({ from: '2026-06-13', to: null }, wednesday)).toBe(
      false
    )
  })
})

describe('nextWeekend', () => {
  it('is the weekend after the coming one on a weekday', () => {
    expect(nextWeekend(wednesday)).toEqual({
      from: '2026-06-20',
      to: '2026-06-21',
    })
  })

  it('is the next full weekend on a Saturday and on a Sunday', () => {
    expect(nextWeekend(saturday)).toEqual({
      from: '2026-06-20',
      to: '2026-06-21',
    })
    expect(nextWeekend(sunday)).toEqual({
      from: '2026-06-20',
      to: '2026-06-21',
    })
  })
})

describe('nextSevenDays', () => {
  it('is today and the six days after it', () => {
    expect(nextSevenDays(wednesday)).toEqual({
      from: '2026-06-10',
      to: '2026-06-16',
    })
  })

  it('crosses a month end', () => {
    expect(nextSevenDays(new Date(2026, 5, 28))).toEqual({
      from: '2026-06-28',
      to: '2026-07-04',
    })
  })
})

describe('sameDates', () => {
  const range = { from: '2026-06-13', to: '2026-06-14' }

  it('matches the exact dates only', () => {
    expect(sameDates({ from: '2026-06-13', to: '2026-06-14' }, range)).toBe(
      true
    )
    expect(sameDates({ from: '2026-06-13', to: '2026-06-15' }, range)).toBe(
      false
    )
    expect(sameDates({ from: null, to: null }, range)).toBe(false)
  })
})

describe('rangeOf', () => {
  it('clears the dates without a day', () => {
    expect(rangeOf([])).toEqual({ from: null, to: null })
  })

  it('makes a single day the start and the end', () => {
    expect(rangeOf(['2026-06-14'])).toEqual({
      from: '2026-06-14',
      to: '2026-06-14',
    })
  })

  it('orders the two days of a period', () => {
    expect(rangeOf(['2026-06-20', '2026-06-14'])).toEqual({
      from: '2026-06-14',
      to: '2026-06-20',
    })
  })
})

describe('latestEnd', () => {
  it('is the last day of a 366-day period', () => {
    expect(latestEnd('2026-06-01')).toBe('2027-06-01')
    expect(latestEnd('2028-01-01')).toBe('2028-12-31')
  })
})

describe('formatDateRange', () => {
  it('is empty without a date', () => {
    expect(formatDateRange(null, null, 'fr', wednesday)).toBe('')
  })

  it('writes a period of the year in the words of the locale', () => {
    expect(formatDateRange('2026-06-14', '2026-06-15', 'fr', wednesday)).toBe(
      '14 → 15 juin'
    )
    expect(formatDateRange('2026-06-14', '2026-06-15', 'en', wednesday)).toBe(
      'Jun 14 → 15'
    )
  })

  it('names both months of a period across them', () => {
    expect(formatDateRange('2026-06-28', '2026-07-02', 'fr', wednesday)).toBe(
      '28 juin → 2 juil.'
    )
  })

  it('writes a single day once, a lone bound being that day', () => {
    expect(formatDateRange('2026-06-14', '2026-06-14', 'fr', wednesday)).toBe(
      '14 juin'
    )
    expect(formatDateRange(null, '2026-06-14', 'fr', wednesday)).toBe('14 juin')
  })

  it('gives the year when it is not the current one', () => {
    expect(formatDateRange('2027-01-02', '2027-01-03', 'fr', wednesday)).toBe(
      '2 → 3 janv. 2027'
    )
    expect(formatDateRange('2026-12-28', '2027-01-02', 'fr', wednesday)).toBe(
      '28 déc. 2026 → 2 janv. 2027'
    )
  })
})
