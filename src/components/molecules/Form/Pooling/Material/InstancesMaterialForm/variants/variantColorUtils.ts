/**
 * Colour badges of variant values (COM-247), GitHub-label style: a value
 * named after a colour gets that colour, the others the palette in order.
 * Colours are stored as lowercase `#rrggbb`, the only shape the API accepts.
 */

/** Distinct mid-tones, each visible on light and dark backgrounds. */
export const VARIANT_COLOR_PALETTE = [
  '#d73a4a', // red
  '#0969da', // blue
  '#1a7f37', // green
  '#fbca04', // yellow
  '#e16f24', // orange
  '#8250df', // purple
  '#db61a2', // pink
  '#0e8a8a', // teal
  '#8a5a2b', // brown
  '#6e7781', // grey
  '#84b62b', // lime
  '#1b3a6b', // navy
] as const

const RED = '#d73a4a'
const BLUE = '#0969da'
const GREEN = '#1a7f37'
const YELLOW = '#fbca04'
const ORANGE = '#e16f24'
const PURPLE = '#8250df'
const PINK = '#db61a2'
const BROWN = '#8a5a2b'
const GREY = '#6e7781'
const NAVY = '#1b3a6b'

/** Colour words (French and English), normalised: lowercase, no accents. */
const COLOR_WORDS: Record<string, string> = {
  rouge: RED,
  red: RED,
  vert: GREEN,
  verte: GREEN,
  green: GREEN,
  bleu: BLUE,
  bleue: BLUE,
  blue: BLUE,
  jaune: YELLOW,
  yellow: YELLOW,
  orange: ORANGE,
  violet: PURPLE,
  violette: PURPLE,
  purple: PURPLE,
  mauve: PURPLE,
  rose: PINK,
  pink: PINK,
  noir: '#1f2328',
  noire: '#1f2328',
  black: '#1f2328',
  blanc: '#ffffff',
  blanche: '#ffffff',
  white: '#ffffff',
  gris: GREY,
  grise: GREY,
  grey: GREY,
  gray: GREY,
  anthracite: '#3a3f44',
  marron: BROWN,
  brown: BROWN,
  chocolat: BROWN,
  beige: '#d9c7a7',
  creme: '#f3ead3',
  cream: '#f3ead3',
  turquoise: '#20b2aa',
  cyan: '#00a3c4',
  kaki: '#8a864e',
  khaki: '#8a864e',
  bordeaux: '#7b1e3a',
  burgundy: '#7b1e3a',
  maroon: '#7b1e3a',
  marine: NAVY,
  navy: NAVY,
  corail: '#f0715a',
  coral: '#f0715a',
  dore: '#d4a017',
  gold: '#d4a017',
  argent: '#c0c4c8',
  silver: '#c0c4c8',
  'bleu marine': NAVY,
  'bleu ciel': '#54aeff',
  'sky blue': '#54aeff',
  'navy blue': NAVY,
  'vert kaki': '#8a864e',
}

const normalize = (label: string): string =>
  label
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/** The colour a word or phrase names, plural forms included ("Rouges"). */
const namedColor = (words: string): string | undefined =>
  COLOR_WORDS[words] ??
  (words.endsWith('s') ? COLOR_WORDS[words.slice(0, -1)] : undefined)

/** The colour a label names, as a whole ("Bleu ciel") or by its first word ("Bleu nuit"). */
export function colorForLabel(label: string): string | undefined {
  const normalized = normalize(label)
  if (normalized === '') return undefined
  return namedColor(normalized) ?? namedColor(normalized.split(' ')[0])
}

const sameColor = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/** First palette colour not in `used`, cycling once every colour is taken. */
function nextPaletteColor(used: string[]): string {
  const free = VARIANT_COLOR_PALETTE.find(
    (color) => !used.some((taken) => sameColor(taken, color))
  )
  return (
    free ?? VARIANT_COLOR_PALETTE[used.length % VARIANT_COLOR_PALETTE.length]
  )
}

/**
 * Colour for a new value: the one its label names, else the first palette
 * colour the axis does not use yet (`used`: the axis' other colours).
 */
export const suggestColor = (label: string, used: string[]): string =>
  colorForLabel(label) ?? nextPaletteColor(used)

/**
 * Gives every value without a colour one, keeping the colours already set.
 * Named colours go first, so "S, Rouge" does not give the palette's red to
 * "S" before "Rouge" claims it.
 */
export function withSuggestedColors<
  T extends { label: string; color?: string | null },
>(values: T[]): (T & { color?: string | null })[] {
  const used = values.flatMap((value) => (value.color ? [value.color] : []))
  const named = values.map((value) =>
    value.color ? undefined : colorForLabel(value.label)
  )
  used.push(...named.filter((color): color is string => color !== undefined))
  return values.map((value, index) => {
    if (value.color) return value
    const color = named[index] ?? nextPaletteColor(used)
    if (named[index] === undefined) used.push(color)
    return { ...value, color }
  })
}
