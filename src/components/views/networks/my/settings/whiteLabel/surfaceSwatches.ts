import type { Appearance } from '@/theme/neutralRamp'

/**
 * The page colours the screen offers, per colour mode.
 *
 * Presets rather than a bare hex field, for the same reason the brand colour has swatches: almost
 * every network arrives wanting "white, not cream" or "darker", and a free picker turns that into
 * a chance to choose a page nobody can read. Each list opens with what the product already wears,
 * so "leave it as it is" is a choice on the same row as the others.
 *
 * Every value here is checked by its own test against {@link assessCanvas}: a preset that earned a
 * warning would be the screen advising against its own suggestion.
 */
export interface SurfaceSwatch {
  hex: string
  /** Translation key under `networks.settings.branding.surfaces.preset`. */
  key: string
}

export const SURFACE_SWATCHES: Record<Appearance, readonly SurfaceSwatch[]> = {
  light: [
    // Communo's own, and the default: warm enough to read as a choice rather than as a blank.
    { hex: '#FEFAEB', key: 'creme' },
    { hex: '#FFFFFF', key: 'blanc' },
    { hex: '#F4F5F7', key: 'perle' },
    { hex: '#F5F0E6', key: 'sable' },
    { hex: '#EEF3F9', key: 'glacier' },
  ],
  dark: [
    { hex: '#2D3748', key: 'ardoise' },
    // The four below the default all keep clear of the two steps the not-yet-migrated cards are
    // pinned to — two under them, two over — so a card still separates from the page behind it.
    { hex: '#07080A', key: 'noir' },
    { hex: '#050A1A', key: 'encre' },
    { hex: '#3C273A', key: 'prune' },
    { hex: '#223426', key: 'foret' },
  ],
}

/** Whether a colour is the platform's own, which is what an empty field means. */
export const isDefaultCanvas = (hex: string, appearance: Appearance): boolean =>
  hex.trim().toUpperCase() === SURFACE_SWATCHES[appearance][0].hex.toUpperCase()
