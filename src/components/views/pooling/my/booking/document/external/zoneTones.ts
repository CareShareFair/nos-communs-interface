import { type ZoneId, zoneParty } from './signatureZonesUtils'

/**
 * Colours of a zone on the page and of its row in the zones panel.
 *
 * The palette's own `solid` cannot outline anything for the community: Communo's yellow is
 * about 1.4:1 on white. A zone sits on the PDF page, white in both colour modes, so its tones
 * do not follow the mode; the panel row does. `zoneTones.test.ts` holds each pairing to WCAG.
 */
export type ZoneTone = {
  /** The tint filling the zone, and the swatch of its row. */
  palette: 'yellow' | 'blue'
  /** Border, resize handle and focus outline of the zone over the page (3:1). */
  ink: string
  /** Label printed in the zone, and its background (4.5:1). */
  labelFg: string
  labelBg: string
  /** Checked border, swatch and focus ring of the row in the panel (3:1 in each mode). */
  panelInk: { base: string; _dark: string }
}

const OWNER: ZoneTone = {
  palette: 'yellow',
  ink: 'yellow.700',
  labelFg: 'yellow.800',
  labelBg: 'yellow.100',
  panelInk: { base: 'yellow.700', _dark: 'yellow.300' },
}

const BORROWER: ZoneTone = {
  palette: 'blue',
  ink: 'blue.600',
  labelFg: 'blue.700',
  labelBg: 'blue.50',
  panelInk: { base: 'blue.600', _dark: 'blue.300' },
}

export const zoneTone = (id: ZoneId): ZoneTone =>
  zoneParty(id) === 'owner:0' ? OWNER : BORROWER
