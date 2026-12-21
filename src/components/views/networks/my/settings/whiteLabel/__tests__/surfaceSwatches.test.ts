import { describe, expect, it } from 'vitest'

import { isAcceptedCanvas } from '@/components/molecules/ColorPicker/canvasGamut'
import {
  isDefaultCanvas,
  SURFACE_SWATCHES,
} from '@/components/views/networks/my/settings/whiteLabel/surfaceSwatches'
import { assessCanvas, DEFAULT_CANVAS } from '@/theme/neutralRamp'

/**
 * A preset the screen would warn about is the screen arguing with itself.
 *
 * The free hex field beside them is where an administrator may land on something the product has
 * an opinion about. These five each have to be a colour it has nothing to say about — which for
 * the dark row means clear of the step the hard-coded cards are still pinned to.
 */
describe('SURFACE_SWATCHES', () => {
  it('offers only colours the screen has no warning about', () => {
    for (const appearance of ['light', 'dark'] as const) {
      for (const swatch of SURFACE_SWATCHES[appearance]) {
        const verdict = assessCanvas(swatch.hex, appearance)?.verdict

        // White is the one exception, and its note is informative: cards separate by their border,
        // which is the design system's own card model rather than a defect.
        expect([swatch.key, verdict]).toEqual([
          swatch.key,
          swatch.hex === '#FFFFFF' ? 'border-only' : 'ok',
        ])
      }
    }
  })

  it('keeps every preset on offer in the colour square, since they are the screen’s own suggestions', () => {
    for (const appearance of ['light', 'dark'] as const) {
      for (const { hex } of SURFACE_SWATCHES[appearance]) {
        expect(isAcceptedCanvas(hex, appearance)).toBe(true)
      }
    }
  })

  it('opens each row with what the product already wears', () => {
    expect(SURFACE_SWATCHES.light[0].hex).toBe(DEFAULT_CANVAS.light)
    expect(SURFACE_SWATCHES.dark[0].hex).toBe(DEFAULT_CANVAS.dark)
  })

  it('names the default whichever way it is spelled', () => {
    expect(isDefaultCanvas('#fefaeb', 'light')).toBe(true)
    expect(isDefaultCanvas(' #2D3748 ', 'dark')).toBe(true)
    expect(isDefaultCanvas('#FFFFFF', 'light')).toBe(false)
  })
})
