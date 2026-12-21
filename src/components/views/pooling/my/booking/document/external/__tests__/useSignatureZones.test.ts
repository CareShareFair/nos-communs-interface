import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import {
  requiredZoneIds,
  type Zones,
  zonesToLayout,
} from '../signatureZonesUtils'
import { useSignatureZones } from '../useSignatureZones'

const ALL = requiredZoneIds({ owner: true, borrower: true })

const remembered: Zones = {
  'owner:0:text': { page: 1, x: 10, y: 70, w: 35, h: 4 },
  'owner:0:signature': { page: 1, x: 10, y: 76, w: 35, h: 9 },
  'borrower:text': { page: 2, x: 55, y: 70, w: 35, h: 4 },
  'borrower:signature': { page: 2, x: 55, y: 76, w: 35, h: 9 },
}
const suggested = zonesToLayout(remembered, ALL).layout

describe('useSignatureZones', () => {
  it('waits for the page count before applying the remembered layout', () => {
    const { result, rerender } = renderHook(
      ({ numPages }) =>
        useSignatureZones({
          required: ALL,
          numPages,
          suggestedLayout: suggested,
        }),
      { initialProps: { numPages: 0 } }
    )
    expect(result.current.zones).toEqual({})

    rerender({ numPages: 2 })

    expect(result.current.zones).toEqual(remembered)
    expect(result.current.complete).toBe(true)
    expect(result.current.layout).toEqual(suggested)
    expect(result.current.touched).toBe(false)
  })

  it('applies the remembered layout only once', () => {
    const { result, rerender } = renderHook(
      ({ numPages }) =>
        useSignatureZones({
          required: ALL,
          numPages,
          suggestedLayout: suggested,
        }),
      { initialProps: { numPages: 2 } }
    )
    act(() => result.current.remove('borrower:text'))
    rerender({ numPages: 3 })

    expect(result.current.zones['borrower:text']).toBeUndefined()
    expect(result.current.touched).toBe(true)
  })

  it('places, moves and reports progress through its callbacks', () => {
    const { result } = renderHook(() =>
      useSignatureZones({ required: ALL, numPages: 2 })
    )

    act(() => result.current.placeAt({ x: 50, y: 50 }))
    act(() => result.current.nudge('owner:0:text', 1, 0))

    expect(result.current.zones['owner:0:text']).toEqual({
      page: 1,
      x: 33.5,
      y: 48,
      w: 35,
      h: 4,
    })
    expect(result.current.active).toBe('owner:0:signature')
    expect(result.current.complete).toBe(false)
    expect(result.current.layout.boxes).toEqual({})

    act(() => result.current.setPage(2))
    expect(result.current.page).toBe(2)
  })
})
