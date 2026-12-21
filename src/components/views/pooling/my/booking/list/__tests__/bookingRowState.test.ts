import { describe, expect, it } from 'vitest'

import { bookingRowState, daysFromToday } from '../bookingRowState'

const NOW = new Date(2026, 10, 20, 15, 30)
const day = (d: number, h = 0) => new Date(2026, 10, d, h).toISOString()

describe('daysFromToday', () => {
  it('counts whole local days', () => {
    expect(daysFromToday(day(20, 23), NOW)).toBe(0)
    expect(daysFromToday(day(21, 0), NOW)).toBe(1)
    expect(daysFromToday(day(18, 9), NOW)).toBe(-2)
  })
})

describe('bookingRowState', () => {
  const confirmed = {
    status: 'confirmed',
    startDate: day(20),
    endDate: day(22),
  }

  it('flags a late return first', () => {
    expect(
      bookingRowState(
        { ...confirmed, endDate: day(18), pickedUpAt: day(15) },
        'owner',
        NOW
      )
    ).toEqual({ tone: 'late', hint: { key: 'late', count: 2 } })
  })

  it('flags a loan renegotiated after the handover once it is late', () => {
    const renegotiated = {
      status: 'counter_proposal',
      startDate: day(15),
      endDate: day(18),
    }
    expect(
      bookingRowState({ ...renegotiated, pickedUpAt: day(15, 9) }, 'owner', NOW)
    ).toEqual({ tone: 'late', hint: { key: 'late', count: 2 } })
    expect(bookingRowState(renegotiated, 'owner', NOW).tone).toBe('neutral')
  })

  it('keeps a day booking due all day long', () => {
    expect(
      bookingRowState(
        { ...confirmed, endDate: day(20), pickedUpAt: day(19) },
        'owner',
        NOW
      )
    ).toEqual({ tone: 'today', hint: { key: 'returnToday' } })
  })

  it('tells a pickup due today from one already recorded', () => {
    expect(bookingRowState(confirmed, 'owner', NOW).hint).toEqual({
      key: 'pickupToday',
    })
    expect(
      bookingRowState({ ...confirmed, startDate: day(19) }, 'owner', NOW).hint
    ).toEqual({ key: 'pickupMissing' })
    expect(
      bookingRowState({ ...confirmed, pickedUpAt: day(20, 9) }, 'owner', NOW)
        .hint
    ).toEqual({ key: 'returnIn', count: 2 })
  })

  it('asks the lender to decide a request starting soon', () => {
    expect(
      bookingRowState(
        {
          status: 'pending',
          startDate: day(23),
          endDate: day(24),
          createdAt: day(17),
        },
        'owner',
        NOW
      )
    ).toEqual({ tone: 'request', hint: { key: 'startsIn', count: 3 } })
    expect(
      bookingRowState(
        {
          status: 'pending',
          startDate: day(23),
          endDate: day(24),
          createdAt: day(17),
        },
        'applicant',
        NOW
      )
    ).toEqual({ tone: 'neutral', hint: { key: 'sent', count: 3 } })
  })

  it('says when a request is answered after its start', () => {
    expect(
      bookingRowState(
        { status: 'pending', startDate: day(18), endDate: day(24) },
        'owner',
        NOW
      ).hint
    ).toEqual({ key: 'startPassed' })
  })

  it('focuses on currentOccurrence for a recurring booking', () => {
    const recurring = {
      status: 'confirmed',
      startDate: day(13),
      endDate: day(27),
      currentOccurrence: {
        id: '/material_booking_occurrences/2',
        position: 2,
        startDate: day(23),
        endDate: day(23),
        pickedUpAt: null,
      },
    }
    expect(bookingRowState(recurring, 'owner', NOW)).toEqual({
      tone: 'neutral',
      hint: { key: 'pickupIn', count: 3 },
    })
  })
})
