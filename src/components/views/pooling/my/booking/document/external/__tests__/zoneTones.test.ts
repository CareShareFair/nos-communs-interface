import { wcagContrast } from 'culori'
import { describe, expect, it } from 'vitest'

import { system } from '@/theme'

import { ZONE_IDS } from '../signatureZonesUtils'
import { zoneTone } from '../zoneTones'

/** A colour token's hex, through the fallback of a themable variable when it has one. */
const hex = (token: string) => {
  const value = system.token(`colors.${token}`)
  const match = /#[0-9a-f]{6}\b/i.exec(value)
  if (!match) throw new Error(`${token} resolves to no hex: ${value}`)
  return match[0]
}

// The PDF page is white in both colour modes; the panel follows the mode.
const PAGE = '#ffffff'
const PANEL_LIGHT = '#ffffff'
const PANEL_DARK = hex('gray.800')

describe.each(ZONE_IDS.map((id) => [id]))('the tone of zone %s', (id) => {
  const tone = zoneTone(id)

  it('outlines the zone on the page at 3:1 at least (WCAG 1.4.11)', () => {
    expect(wcagContrast(hex(tone.ink), PAGE)).toBeGreaterThanOrEqual(3)
  })

  it('prints its label at 4.5:1 at least (WCAG 1.4.3)', () => {
    expect(
      wcagContrast(hex(tone.labelFg), hex(tone.labelBg))
    ).toBeGreaterThanOrEqual(4.5)
  })

  it('marks its row in the panel at 3:1 at least, in both colour modes', () => {
    expect(
      wcagContrast(hex(tone.panelInk.base), PANEL_LIGHT)
    ).toBeGreaterThanOrEqual(3)
    expect(
      wcagContrast(hex(tone.panelInk._dark), PANEL_DARK)
    ).toBeGreaterThanOrEqual(3)
  })
})
