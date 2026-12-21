import { wcagContrast } from 'culori'

import { NETWORK_COLOR_PALETTE } from '@/components/molecules/Form/Networks/networkColorPalette'
import { PERIOD_COLORS } from '@/domain/booking/types'
import { deriveBrandRamp } from '@/theme/brandRamp'

import {
  getMarkerBg,
  getMarkerRing,
  getPeriodMarkerColor,
  getTextColor,
  SELECTION_BAND_BG,
} from '../dayCellColors'

describe('dayCellColors', () => {
  describe('selected start and end days', () => {
    it.each(['start', 'end'] as const)(
      'paints a %s day with the white-label brand pair',
      (state) => {
        expect(getMarkerBg({ state })).toBe('brand.solid')
        expect(getTextColor({ state })).toBe('brand.contrast')
      }
    )

    it('uses the brand pair for the brand-coloured (day) period too', () => {
      const periodColor = PERIOD_COLORS.day
      expect(getMarkerBg({ state: 'start', periodColor })).toBe('brand.solid')
      expect(getTextColor({ state: 'start', periodColor })).toBe(
        'brand.contrast'
      )
    })

    it('puts the white number on the dark step of any other period colour', () => {
      const periodColor = PERIOD_COLORS.week
      expect(getMarkerBg({ state: 'end', periodColor })).toBe(periodColor.text)
      expect(getTextColor({ state: 'end', periodColor })).toBe('white')
    })

    it('draws no marker on days that are not a range boundary', () => {
      expect(getMarkerBg({ state: 'selected' })).toBeUndefined()
      expect(getMarkerBg({ state: 'normal' })).toBeUndefined()
    })
  })

  describe('disabled days', () => {
    it('greys past days with a mode-aware semantic token', () => {
      expect(getTextColor({ state: 'disabled' })).toBe('fg.subtle')
    })

    it('keeps the delay-window days readable', () => {
      expect(getTextColor({ state: 'disabled', isDelayDisabled: true })).toBe(
        'gray.500'
      )
    })
  })

  describe('the brand disc against the selection band', () => {
    it('never paints the band with the colour the disc wears', () => {
      expect(SELECTION_BAND_BG).not.toBe(getMarkerBg({ state: 'start' }))
    })

    it.each(['start', 'end'] as const)(
      'rings a brand %s disc so it stands out from the band',
      (state) => {
        expect(getMarkerRing({ state })).toBe('brand.fg')
        expect(getMarkerRing({ state, periodColor: PERIOD_COLORS.day })).toBe(
          PERIOD_COLORS.day.text
        )
      }
    )

    it('leaves non-brand discs, already dark on a pale band, unringed', () => {
      expect(
        getMarkerRing({ state: 'start', periodColor: PERIOD_COLORS.week })
      ).toBeUndefined()
      expect(getMarkerRing({ state: 'selected' })).toBeUndefined()
    })

    // No period: ring brand.fg (800 light / 300 dark) on band brand.subtle (100 / 900).
    // Day period: ring brand.700 on band brand.100, in both modes.
    it.each([...NETWORK_COLOR_PALETTE, '#FFFFFF', '#000000'])(
      'keeps the ring at 3:1 or more against the band in both modes for %s',
      (colour) => {
        const ramp = deriveBrandRamp(colour)!
        expect(wcagContrast(ramp[800], ramp[100])).toBeGreaterThanOrEqual(3)
        expect(wcagContrast(ramp[300], ramp[900])).toBeGreaterThanOrEqual(3)
        expect(wcagContrast(ramp[700], ramp[100])).toBeGreaterThanOrEqual(3)
      }
    )
  })

  describe('legend and tooltip swatches', () => {
    it('wear the tone of the disc for every period', () => {
      for (const periodColor of Object.values(PERIOD_COLORS)) {
        expect(getPeriodMarkerColor(periodColor)).toBe(
          getMarkerBg({ state: 'start', periodColor })
        )
      }
    })
  })

  it('writes the days inside the range in the mode-aware foreground', () => {
    expect(getTextColor({ state: 'selected' })).toBe('fg')
    expect(SELECTION_BAND_BG).toBe('brand.subtle')
  })
})
