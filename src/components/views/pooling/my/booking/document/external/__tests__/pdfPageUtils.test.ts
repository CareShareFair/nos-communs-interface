import { describe, expect, it } from 'vitest'

import { cssViewportScale, pageAtOffset } from '../pdfPageUtils'

describe('cssViewportScale', () => {
  it('turns a display zoom into a pdf.js viewport scale (points to CSS pixels)', () => {
    expect(cssViewportScale(1)).toBeCloseTo(96 / 72)
    expect(cssViewportScale(0.75)).toBeCloseTo(1)
  })
})

describe('pageAtOffset', () => {
  const tops = [0, 1000, 2000]

  it('finds the page under an offset of the scroll body', () => {
    expect(pageAtOffset(tops, 10)).toBe(1)
    expect(pageAtOffset(tops, 1000)).toBe(2)
    expect(pageAtOffset(tops, 2500)).toBe(3)
  })

  it('falls back to the first page', () => {
    expect(pageAtOffset([], 10)).toBe(1)
    expect(pageAtOffset(tops, -5)).toBe(1)
  })
})
