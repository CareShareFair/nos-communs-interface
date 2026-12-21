import {
  type Appearance,
  assessCanvas,
  CANVAS_BOUNDS,
  relativeLuminance,
} from '@/theme/neutralRamp'

/**
 * Which part of the picker's square a page colour may come from, for each colour mode.
 *
 * The picker works in HSB: hue on the slider, saturation across the square, brightness up it. At a
 * given hue and saturation every RGB channel is proportional to brightness, so luminance only ever
 * rises as the thumb goes up — the boundary between "a page for this mode" and "a page for the
 * other one" is a single curve across the square, found column by column by bisection.
 *
 * Everything is measured on the 8-bit hex the API will store rather than on the continuous colour:
 * rounding is monotone too, so the bisection stays exact, and a thumb resting on the curve can
 * never produce a hex that `assessCanvas` — and the server behind it — then refuses.
 */
export interface Hsb {
  /** 0–360. */
  hue: number
  /** 0–100. */
  saturation: number
  /** 0–100. */
  brightness: number
}

const ITERATIONS = 24

export const hsbToHex = ({ hue, saturation, brightness }: Hsb): string => {
  const h = ((hue % 360) + 360) % 360
  const s = Math.min(100, Math.max(0, saturation)) / 100
  const v = Math.min(100, Math.max(0, brightness)) / 100

  const channel = (n: number): string => {
    const k = (n + h / 60) % 6
    const value = v - v * s * Math.max(0, Math.min(k, 4 - k, 1))

    return Math.round(value * 255)
      .toString(16)
      .padStart(2, '0')
  }

  return `#${channel(5)}${channel(3)}${channel(1)}`.toUpperCase()
}

const accepts = (luminance: number, appearance: Appearance): boolean =>
  appearance === 'light'
    ? luminance >= CANVAS_BOUNDS.light.minLuminance
    : luminance <= CANVAS_BOUNDS.dark.maxLuminance

const luminanceOf = (hsb: Hsb): number => relativeLuminance(hsbToHex(hsb))

/**
 * The brightness where a column stops being refused: the lowest accepted one in light mode, the
 * highest in dark mode. Null when no brightness at all is accepted, which only happens in light
 * mode — a saturated blue tops out far below the light threshold, while black is always a dark page.
 */
export const canvasBrightnessLimit = (
  hue: number,
  saturation: number,
  appearance: Appearance
): number | null => {
  const at = (brightness: number) =>
    accepts(luminanceOf({ hue, saturation, brightness }), appearance)

  if (appearance === 'light') {
    if (!at(100)) return null

    // `high` is always accepted and `low` never is: black is not a light page.
    let low = 0
    let high = 100

    for (let i = 0; i < ITERATIONS; i++) {
      const middle = (low + high) / 2
      if (at(middle)) high = middle
      else low = middle
    }

    return high
  }

  let low = 0
  let high = 100
  if (at(high)) return high

  for (let i = 0; i < ITERATIONS; i++) {
    const middle = (low + high) / 2
    if (at(middle)) low = middle
    else high = middle
  }

  return low
}

/**
 * The closest accepted colour, keeping the hue and moving as little as the square allows.
 *
 * Brightness first, along the column the thumb is in. When the whole column is refused — light
 * mode, a hue too dark to lighten into a page at this saturation — the colour is washed out
 * instead, to the most saturated version of that hue that still reads as a light page.
 */
export const clampCanvasHsb = (hsb: Hsb, appearance: Appearance): Hsb => {
  const limit = canvasBrightnessLimit(hsb.hue, hsb.saturation, appearance)

  if (limit === null) {
    // At full brightness luminance falls as saturation rises (every channel goes 1 → its hue
    // share), and saturation 0 is white — so the answer is again a single crossing.
    const at = (saturation: number) =>
      accepts(luminanceOf({ ...hsb, saturation, brightness: 100 }), appearance)

    let low = 0
    let high = hsb.saturation

    for (let i = 0; i < ITERATIONS; i++) {
      const middle = (low + high) / 2
      if (at(middle)) low = middle
      else high = middle
    }

    return { ...hsb, saturation: low, brightness: 100 }
  }

  const brightness =
    appearance === 'light'
      ? Math.max(hsb.brightness, limit)
      : Math.min(hsb.brightness, limit)

  return { ...hsb, brightness }
}

/** Whether the colour mode's own verdict accepts this hex, which is what the API repeats. */
export const isAcceptedCanvas = (
  hex: string,
  appearance: Appearance
): boolean => {
  const verdict = assessCanvas(hex, appearance)?.verdict

  return verdict !== 'too-dark' && verdict !== 'too-light'
}

/**
 * The refused part of the square at this hue, as polygon points in a 0–100 box whose y axis runs
 * down (brightness 100 at the top), ready for an SVG laid over the picker.
 */
export const refusedZonePolygon = (
  hue: number,
  appearance: Appearance,
  samples = 48
): Array<[number, number]> => {
  const curve: Array<[number, number]> = []

  for (let i = 0; i <= samples; i++) {
    const saturation = (i / samples) * 100
    const limit = canvasBrightnessLimit(hue, saturation, appearance)

    // A column refused entirely is shaded to the top.
    curve.push([saturation, 100 - (limit ?? 100)])
  }

  return appearance === 'light'
    ? [...curve, [100, 100], [0, 100]]
    : [[0, 0], [100, 0], ...curve.reverse()]
}
