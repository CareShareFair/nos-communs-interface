import { describe, expect, it } from 'vitest'

import { bookingTrackSteps } from '../bookingTrackSteps'

const NOW = new Date(2026, 10, 20, 15)
const day = (d: number, h = 0) => new Date(2026, 10, d, h).toISOString()
const base = {
  startDate: day(18, 9),
  endDate: day(22),
  createdAt: day(10, 12),
}
const summary = (steps: ReturnType<typeof bookingTrackSteps>) =>
  steps.map((s) => `${s.key}:${s.state}`)

describe('bookingTrackSteps', () => {
  it('waits for the lender on a pending request', () => {
    expect(
      summary(bookingTrackSteps({ ...base, status: 'pending' }, 'owner', NOW))
    ).toEqual([
      'requestReceived:done',
      'awaiting:current',
      'pickup:upcoming',
      'return:upcoming',
    ])
  })

  it('waits for the handover once accepted, then for the return', () => {
    expect(
      summary(
        bookingTrackSteps({ ...base, status: 'confirmed' }, 'applicant', NOW)
      )
    ).toEqual([
      'requestSent:done',
      'accepted:done',
      'pickup:current',
      'return:upcoming',
    ])
    const out = bookingTrackSteps(
      { ...base, status: 'confirmed', pickedUpAt: day(18, 10) },
      'owner',
      NOW
    )
    expect(summary(out).slice(2)).toEqual(['pickedUp:done', 'return:current'])
    expect(out[2].date).toBe(day(18, 10))
  })

  it('flags a return past its last day, renegotiated or not', () => {
    const late = { ...base, endDate: day(19), pickedUpAt: day(18, 10) }
    expect(
      bookingTrackSteps({ ...late, status: 'confirmed' }, 'owner', NOW)[3].state
    ).toBe('late')
    expect(
      bookingTrackSteps({ ...late, status: 'counter_proposal' }, 'owner', NOW)
        .slice(1)
        .map((s) => s.state)
    ).toEqual(['done', 'done', 'late'])
  })

  it('switches the rest off once turned down', () => {
    expect(
      summary(bookingTrackSteps({ ...base, status: 'rejected' }, 'owner', NOW))
    ).toEqual([
      'requestReceived:done',
      'rejected:done',
      'pickup:off',
      'return:off',
    ])
  })

  it('completes on return, and only says archived for an archived booking', () => {
    expect(
      bookingTrackSteps({ ...base, status: 'returned' }, 'owner', NOW).every(
        (s) => s.state === 'done'
      )
    ).toBe(true)
    expect(
      summary(bookingTrackSteps({ ...base, status: 'closed' }, 'owner', NOW))
    ).toEqual(['requestReceived:done', 'archived:done'])
  })
})
