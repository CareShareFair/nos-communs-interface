import { describe, expect, it } from 'vitest'

import { segmentInteraction } from '../viewSwitchStyles'

describe('segmentInteraction', () => {
  it('keeps the pressed segment inverted under the pointer', () => {
    const styles = segmentInteraction(true)

    expect(styles._pressed).toEqual({ bg: 'bg.inverted', color: 'fg.inverted' })
    expect(styles._hover).toEqual(styles._pressed)
  })

  it('tints the other segment with the brand and keeps its text readable', () => {
    const styles = segmentInteraction(false)

    expect(styles._hover).toEqual({ bg: 'brand.subtle', color: 'fg' })
    expect(styles._pressed).toEqual({ bg: 'bg.inverted', color: 'fg.inverted' })
  })

  it('names tokens only, never a colour', () => {
    for (const pressed of [true, false]) {
      const values = Object.values(segmentInteraction(pressed)).flatMap(
        (style) => Object.values(style as object) as unknown[]
      )
      expect(values.length).toBeGreaterThan(0)
      for (const value of values) {
        expect(value).toMatch(/^(bg|fg|brand)(\.[a-z]+)?$/)
      }
    }
  })
})
