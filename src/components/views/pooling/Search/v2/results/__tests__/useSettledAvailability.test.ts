import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import {
  type AvailabilityIndex,
  type AvailabilityItem,
  NO_AVAILABILITY,
} from '../availabilityBatch'
import { useSettledAvailability } from '../useSettledAvailability'

const item = (
  materialId: string,
  status: AvailabilityItem['status']
): AvailabilityItem => ({
  materialId,
  availableQuantity: status === 'covers' ? 40 : 0,
  capacity: 40,
  status,
})

const answered = (items: AvailabilityItem[]): AvailabilityIndex => ({
  active: true,
  pending: false,
  quantity: 40,
  byId: new Map(items.map((entry) => [entry.materialId, entry])),
})

const loading: AvailabilityIndex = {
  active: true,
  pending: true,
  quantity: 41,
  byId: new Map(),
}

const render = (availability: AvailabilityIndex, ids: string[]) =>
  renderHook(
    ({ availability, ids }) => useSettledAvailability(availability, ids),
    { initialProps: { availability, ids } }
  )

describe('useSettledAvailability', () => {
  it('hands out the current availability once answered', () => {
    const first = answered([item('a', 'covers')])
    const { result } = render(first, ['a', 'b'])

    expect(result.current).toBe(first)
  })

  it('keeps the last answer while the next one loads for the same results', () => {
    const first = answered([item('b', 'covers')])
    const { result, rerender } = render(first, ['a', 'b'])

    rerender({ availability: loading, ids: ['b', 'a'] })
    expect(result.current).toBe(first)

    const next = answered([item('a', 'covers')])
    rerender({ availability: next, ids: ['b', 'a'] })
    expect(result.current).toBe(next)
  })

  it('does not order other results by the last answer', () => {
    const { result, rerender } = render(answered([item('a', 'covers')]), [
      'a',
      'b',
    ])

    rerender({ availability: loading, ids: ['a', 'c'] })
    expect(result.current).toBe(loading)
  })

  it('forgets the last answer once the dates are cleared', () => {
    const { result, rerender } = render(answered([item('a', 'covers')]), ['a'])

    rerender({ availability: NO_AVAILABILITY, ids: ['a'] })
    rerender({ availability: loading, ids: ['a'] })
    expect(result.current).toBe(loading)
  })
})
