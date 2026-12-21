import { describe, expect, it } from 'vitest'

import { placeCard } from '../hoverCardGeometry'

const MAP = { width: 800, height: 600 }
const SIZE = { width: 260, height: 240 }

describe('placeCard', () => {
  it('grows upwards from the bottom of the marker, centred on it', () => {
    const anchor = { left: 380, top: 300, width: 40, height: 40 }

    expect(placeCard(anchor, SIZE, MAP)).toEqual({
      left: 270,
      top: 100,
      width: 260,
      height: 240,
    })
  })

  it('stays inside the sides of the map near them', () => {
    const left = placeCard(
      { left: 2, top: 300, width: 40, height: 40 },
      SIZE,
      MAP
    )
    const right = placeCard(
      { left: 780, top: 300, width: 40, height: 40 },
      SIZE,
      MAP
    )

    expect(left.left).toBe(8)
    expect(right.left + right.width).toBe(792)
  })

  it('grows downwards from the top of a marker near the top of the map', () => {
    const anchor = { left: 380, top: 20, width: 40, height: 40 }

    expect(placeCard(anchor, SIZE, MAP).top).toBe(20)
  })

  it('stays above the bottom of the map', () => {
    const anchor = { left: 380, top: 590, width: 40, height: 40 }
    const placed = placeCard(anchor, SIZE, MAP)

    expect(placed.top + placed.height).toBeLessThanOrEqual(592)
  })

  it('shrinks to a map smaller than the card', () => {
    const placed = placeCard(
      { left: 100, top: 100, width: 40, height: 40 },
      SIZE,
      { width: 200, height: 150 }
    )

    expect(placed).toEqual({ left: 8, top: 8, width: 184, height: 134 })
  })
})
