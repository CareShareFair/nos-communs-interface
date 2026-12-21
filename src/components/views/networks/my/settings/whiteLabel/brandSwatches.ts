import { isCompleteHex } from '@/components/molecules/ColorPicker/colorHex'

/**
 * The palette offered on the identity screen, and the question it has to answer.
 *
 * Eight colours rather than a free wheel: almost every network arrives wanting "our blue", and
 * a picker that lets them land on a shade unreadable against white makes the product look
 * broken in their own colours. The list is the design's, opening with Communo's yellow so
 * "leave it as it is" is a choice on the same row as the others.
 *
 * A hex field sits beside them for the networks that do have a brand book, which is why the
 * contrast check below exists at all — the swatches are known-good, what someone types is not.
 */
export const BRAND_SWATCHES = [
  '#FFDE59',
  '#7C5CFF',
  '#2563EB',
  '#0EA5A4',
  '#E0453A',
  '#DB2777',
  '#16A34A',
  '#F97316',
] as const

const channel = (hex: string, at: number): number =>
  parseInt(hex.slice(at, at + 2), 16) / 255

/** Relative luminance, per WCAG 2.1 §1.4.3. */
const luminance = (hex: string): number => {
  const linear = (c: number): number =>
    c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4

  return (
    0.2126 * linear(channel(hex, 1)) +
    0.7152 * linear(channel(hex, 3)) +
    0.0722 * linear(channel(hex, 5))
  )
}

const contrastWith = (hex: string, otherLuminance: number): number => {
  const own = luminance(hex)
  const [light, dark] =
    own > otherLuminance ? [own, otherLuminance] : [otherLuminance, own]

  return (light + 0.05) / (dark + 0.05)
}

export interface BrandContrast {
  /** Against the light theme's page background. */
  onLight: number
  /** Against the dark theme's. */
  onDark: number
  /** Whether both reach 4.5:1, the AA threshold for body-sized text. */
  passesAA: boolean
}

/**
 * How the colour fares against both themes, since the app has two and a network picks once.
 *
 * Measured against the actual page backgrounds rather than pure white and black: a colour that
 * passes against #FFFFFF can still fail against the near-white the light theme really uses,
 * and telling someone their choice is fine when it is not is worse than not telling them.
 *
 * Returns null for anything that is not a complete hex — a half-typed value is not a failure,
 * and flashing a red warning at every keystroke teaches people to ignore it.
 */
export const brandContrast = (hex: string): BrandContrast | null => {
  if (!isCompleteHex(hex)) return null

  const onLight = contrastWith(hex, luminance('#FFFFFF'))
  const onDark = contrastWith(hex, luminance('#141D2C'))

  return { onLight, onDark, passesAA: onLight >= 4.5 && onDark >= 4.5 }
}
