import { describe, expect, it } from 'vitest'

import type { Appearance } from '@/theme/neutralRamp'

import {
  canvasBrightnessLimit,
  clampCanvasHsb,
  hsbToHex,
  isAcceptedCanvas,
  refusedZonePolygon,
} from '../canvasGamut'

const MODES: Appearance[] = ['light', 'dark']

/**
 * The page picker promises that whatever the thumb lands on is a page the API accepts. If the
 * square and `assessCanvas` ever disagreed, the page would repaint in a colour the save then
 * refuses — the exact failure the hatched zone exists to prevent.
 */
describe('clampCanvasHsb', () => {
  it('never lands on a colour the colour mode refuses', () => {
    for (const appearance of MODES) {
      for (let hue = 0; hue < 360; hue += 15) {
        for (let saturation = 0; saturation <= 100; saturation += 10) {
          for (let brightness = 0; brightness <= 100; brightness += 10) {
            const clamped = clampCanvasHsb(
              { hue, saturation, brightness },
              appearance
            )

            expect(
              isAcceptedCanvas(hsbToHex(clamped), appearance),
              `${appearance} h${hue} s${saturation} b${brightness} → ${hsbToHex(clamped)}`
            ).toBe(true)
          }
        }
      }
    }
  })

  it('leaves an accepted colour where it is', () => {
    const cream = { hue: 48, saturation: 8, brightness: 99 }
    const ink = { hue: 220, saturation: 60, brightness: 10 }

    expect(clampCanvasHsb(cream, 'light')).toEqual(cream)
    expect(clampCanvasHsb(ink, 'dark')).toEqual(ink)
  })

  it('washes out a hue too dark to lighten into a light page', () => {
    const blue = { hue: 240, saturation: 100, brightness: 100 }
    const clamped = clampCanvasHsb(blue, 'light')

    expect(clamped.hue).toBe(240)
    expect(clamped.brightness).toBe(100)
    expect(clamped.saturation).toBeLessThan(100)
    expect(clamped.saturation).toBeGreaterThan(0)
  })

  it('darkens a pastel into a dark page, keeping hue and saturation', () => {
    const pastel = { hue: 330, saturation: 30, brightness: 95 }
    const clamped = clampCanvasHsb(pastel, 'dark')

    expect(clamped.hue).toBe(330)
    expect(clamped.saturation).toBe(30)
    expect(clamped.brightness).toBeLessThan(40)
  })
})

describe('canvasBrightnessLimit', () => {
  it('has no accepted brightness for a saturated blue in light mode', () => {
    expect(canvasBrightnessLimit(240, 100, 'light')).toBeNull()
  })

  it('always accepts black as a dark page', () => {
    for (let hue = 0; hue < 360; hue += 30) {
      expect(canvasBrightnessLimit(hue, 100, 'dark')).not.toBeNull()
    }
  })
})

describe('refusedZonePolygon', () => {
  it('shades the whole saturated end of a blue column in light mode', () => {
    const points = refusedZonePolygon(240, 'light')
    const [, top] = points.find(([x]) => x === 100) ?? []

    expect(top).toBe(0)
  })

  it('never shades the bottom edge in dark mode, where black always passes', () => {
    const curve = refusedZonePolygon(200, 'dark').slice(2)

    for (const [, y] of curve) {
      expect(y).toBeLessThan(100)
    }
  })
})
