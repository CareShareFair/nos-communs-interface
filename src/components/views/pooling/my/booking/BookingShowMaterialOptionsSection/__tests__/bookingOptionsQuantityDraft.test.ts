import { describe, expect, it } from 'vitest'

import {
  bookingOptionsFingerprintFromEdges,
  buildUpdateBookingOptionsMutationRows,
  isBookingOptionsQuantitiesDirty,
  mergedBookingOptionsQuantities,
  reconcileBookingOptionsLocalWithCaps,
} from '../bookingOptionsQuantityDraft'

describe('bookingOptionsFingerprintFromEdges', () => {
  it('joins stable id:quantity pairs', () => {
    expect(
      bookingOptionsFingerprintFromEdges([
        { node: { id: 'a', quantity: 1 } },
        { node: { id: 'b', quantity: 2 } },
      ])
    ).toBe('a:1|b:2')
  })

  it('skips edges without id', () => {
    expect(
      bookingOptionsFingerprintFromEdges([{ node: { quantity: 1 } }])
    ).toBe('')
  })
})

describe('reconcileBookingOptionsLocalWithCaps', () => {
  it('returns null when server quantities already respect caps', () => {
    expect(
      reconcileBookingOptionsLocalWithCaps(
        { x: 2 },
        { x: 2 },
        { x: 0 },
        { x: 5 }
      )
    ).toBeNull()
  })

  it('returns overrides when local exceeds max', () => {
    expect(
      reconcileBookingOptionsLocalWithCaps(
        { x: 10 },
        { x: 2 },
        { x: 0 },
        { x: 5 }
      )
    ).toEqual({ x: 5 })
  })
})

describe('mergedBookingOptionsQuantities', () => {
  it('merges local override over server', () => {
    expect(mergedBookingOptionsQuantities({ a: 1, b: 2 }, { b: 3 })).toEqual({
      a: 1,
      b: 3,
    })
  })
})

describe('isBookingOptionsQuantitiesDirty', () => {
  it('is false when local is null', () => {
    expect(isBookingOptionsQuantitiesDirty(null, { a: 1 }, { a: 1 })).toBe(
      false
    )
  })

  it('is true when merged differs from server for a known key', () => {
    expect(isBookingOptionsQuantitiesDirty({ a: 2 }, { a: 1 }, { a: 2 })).toBe(
      true
    )
  })
})

describe('buildUpdateBookingOptionsMutationRows', () => {
  it('maps option ids to line ids with clamped quantities', () => {
    expect(
      buildUpdateBookingOptionsMutationRows(
        { opt: 10 },
        { opt: 99 },
        { opt: 'line-1' },
        { opt: 0 },
        { opt: 5 }
      )
    ).toEqual([{ materialBookingOptionId: 'line-1', quantity: 5 }])
  })
})
