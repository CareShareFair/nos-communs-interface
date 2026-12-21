import { describe, expect, it } from 'vitest'

import { fitZoom, nextZoom, remainingHeight } from '../previewZoom'

describe('preview zoom', () => {
  it('steps through the zoom levels and stops at both ends', () => {
    expect(nextZoom(1, 1)).toBe(1.25)
    expect(nextZoom(1, -1)).toBe(0.75)
    expect(nextZoom(0.5, -1)).toBe(0.5)
    expect(nextZoom(3, 1)).toBe(3)
  })

  it('snaps an in-between zoom to the next level in the asked direction', () => {
    expect(nextZoom(1.1, 1)).toBe(1.25)
    expect(nextZoom(1.1, -1)).toBe(1)
  })

  it('fits the A4 sheet to the available width, never above 200 %', () => {
    expect(fitZoom(794 + 48)).toBe(1)
    expect(fitZoom(397 + 48)).toBe(0.5)
    expect(fitZoom(5000)).toBe(2)
  })

  it('fits any page width, A4 by default', () => {
    expect(fitZoom(612 + 48, 612)).toBe(1)
    expect(fitZoom(306 + 48, 612)).toBe(0.5)
    expect(fitZoom(794 + 48, 794)).toBe(fitZoom(794 + 48))
  })

  it('gives a workspace the height left below its top, with a floor', () => {
    expect(remainingHeight(1000, 200)).toBe(800)
    expect(remainingHeight(600, 400, 480)).toBe(480)
  })
})
