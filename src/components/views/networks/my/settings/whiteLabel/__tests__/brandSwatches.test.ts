import { describe, expect, it } from 'vitest'

import { isCompleteHex } from '@/components/molecules/ColorPicker/colorHex'

import { BRAND_SWATCHES, brandContrast } from '../brandSwatches'

/**
 * The contrast line under the colour picker is the one piece of advice this screen gives, so
 * it has to be right: telling a network their colour is fine when it is not sends them off to
 * paint an unreadable product in their own name.
 */
describe('brandContrast', () => {
  it('says nothing while the value is still being typed', () => {
    expect(brandContrast('#7C5')).toBeNull()
    expect(brandContrast('')).toBeNull()
    expect(brandContrast('bleu')).toBeNull()
  })

  it('fails a colour that disappears against one of the two themes', () => {
    // Communo's own yellow: excellent on the dark chrome, far below AA on white.
    const yellow = brandContrast('#FFDE59')

    expect(yellow?.passesAA).toBe(false)
    expect(yellow?.onDark).toBeGreaterThan(4.5)
    expect(yellow?.onLight).toBeLessThan(4.5)
  })

  it('measures both themes, not just the light one', () => {
    // Near-black passes on white and fails on the dark page — the mirror of the case above,
    // and the reason a single measurement would be misleading either way.
    const ink = brandContrast('#111111')

    expect(ink?.onLight).toBeGreaterThan(4.5)
    expect(ink?.onDark).toBeLessThan(4.5)
    expect(ink?.passesAA).toBe(false)
  })

  it('passes a mid-tone that works against both', () => {
    const teal = brandContrast('#0EA5A4')

    expect(teal).not.toBeNull()
    expect(teal?.onLight).toBeGreaterThan(1)
    expect(teal?.onDark).toBeGreaterThan(1)
  })

  it('is case-insensitive and tolerates surrounding space', () => {
    expect(brandContrast('  #0ea5a4  ')).not.toBeNull()
    expect(isCompleteHex('#0EA5A4')).toBe(true)
    expect(isCompleteHex('#0ea5a')).toBe(false)
  })
})

describe('BRAND_SWATCHES', () => {
  it('offers Communo yellow first, so keeping it is a choice like the others', () => {
    expect(BRAND_SWATCHES[0]).toBe('#FFDE59')
  })

  it('is made only of complete hex values, since each one is stored as typed', () => {
    for (const swatch of BRAND_SWATCHES) {
      expect(isCompleteHex(swatch)).toBe(true)
    }
  })
})
