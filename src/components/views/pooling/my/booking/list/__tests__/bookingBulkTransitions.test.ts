import { describe, expect, it } from 'vitest'

import { commonBulkTransitions } from '../bookingBulkTransitions'

const NOW = new Date(2026, 10, 24, 12)
const PAST = '2026-11-20T00:00:00+00:00'
const FUTURE = '2026-12-20T00:00:00+00:00'

const booking = (transitions: string[], endDate = FUTURE) => ({
  endDate,
  statusTransitionAvailables: transitions,
})

describe('commonBulkTransitions', () => {
  it('offers what every selected booking can do, in the bar order', () => {
    expect(
      commonBulkTransitions(
        [booking(['confirm', 'reject']), booking(['reject', 'confirm'])],
        NOW
      )
    ).toEqual(['reject', 'confirm'])
  })

  it('hides a transition as soon as one booking cannot take it', () => {
    expect(
      commonBulkTransitions(
        [booking(['confirm', 'reject']), booking(['return', 'close'], PAST)],
        NOW
      )
    ).toEqual([])
    expect(
      commonBulkTransitions(
        [booking(['confirm', 'reject']), booking(['reject'])],
        NOW
      )
    ).toEqual(['reject'])
  })

  it('waits for the end of every booking before a return or a closing, as a row does', () => {
    expect(
      commonBulkTransitions(
        [
          booking(['return', 'close'], PAST),
          booking(['return', 'close'], PAST),
        ],
        NOW
      )
    ).toEqual(['return', 'close'])
    expect(
      commonBulkTransitions(
        [booking(['return', 'close'], PAST), booking(['return', 'close'])],
        NOW
      )
    ).toEqual([])
  })

  it('offers nothing without a selection, nor for transitions the bar does not handle', () => {
    expect(commonBulkTransitions([], NOW)).toEqual([])
    expect(commonBulkTransitions([booking(['cancel'])], NOW)).toEqual([])
  })
})
