import { describe, expect, it } from 'vitest'

import { NETWORK_COLOR_PALETTE } from '@/components/molecules/Form/Networks/networkColorPalette'
import {
  BRAND_STEPS,
  brandRampCssVariables,
  deriveBrandRamp,
  deriveBrandText,
  deriveOnBrand,
  deriveOnBrandOptions,
  hexToOklch,
} from '@/theme/brandRamp'

/**
 * A free colour wheel means an admin can pick anything, so these are the colours the ramp has
 * to survive: every curated swatch, plus the three a picker makes easy to reach and that break
 * naive ramp generation — pure white, pure black, and the most saturated yellow there is.
 */
const COLOURS = [
  ...NETWORK_COLOR_PALETTE,
  '#FFFFFF',
  '#000000',
  '#FFFF00',
] as const

const srgbToLinear = (channel: number): number =>
  channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4

const relativeLuminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) =>
    srgbToLinear(parseInt(hex.slice(i, i + 2), 16) / 255)
  )

  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG 2.2 contrast ratio (1.4.3). */
const contrastRatio = (a: string, b: string): number => {
  const [high, low] = [relativeLuminance(a), relativeLuminance(b)].sort(
    (x, y) => y - x
  )

  return (high + 0.05) / (low + 0.05)
}

const BLACK = '#000000'
const WHITE = '#ffffff'
/** `gray.700`, the app shell's dark canvas. */
const DARK_CANVAS = '#2d3748'

const AA = 4.5
/** WCAG 2.2 §1.4.11, the bar for a user interface component's boundary. */
const UI_COMPONENT = 3

describe('deriveBrandRamp', () => {
  it('refuses anything that is not a six-digit hex colour', () => {
    for (const input of [
      null,
      undefined,
      '',
      'rebeccapurple',
      '#fff',
      '#12345g',
    ]) {
      expect(deriveBrandRamp(input)).toBeNull()
    }
  })

  it('produces every step as a renderable sRGB hex', () => {
    for (const colour of COLOURS) {
      const ramp = deriveBrandRamp(colour)

      expect(ramp).not.toBeNull()
      for (const step of BRAND_STEPS) {
        expect(ramp?.[step]).toMatch(/^#[0-9a-f]{6}$/)
      }
    }
  })

  /**
   * The whole guarantee in one assertion: a step's lightness does not depend on the colour that
   * was picked. If this fails, every contrast expectation below is accidental.
   */
  it('holds each step at the same lightness whatever colour is chosen', () => {
    const reference = deriveBrandRamp(NETWORK_COLOR_PALETTE[0])

    for (const colour of COLOURS) {
      const ramp = deriveBrandRamp(colour)

      for (const step of BRAND_STEPS) {
        const expected = hexToOklch(reference?.[step] ?? '')?.lightness ?? -1
        const actual = hexToOklch(ramp?.[step] ?? '')?.lightness ?? -2

        expect(actual).toBeCloseTo(expected, 2)
      }
    }
  })

  /**
   * A blue stays blue: the ramp must not drift towards yellow's own hue the way the Communo
   * ramp does (96° at the top, 54° at the bottom).
   *
   * The tolerance is one degree rather than exact. Pulling an out-of-gamut colour back into
   * sRGB and then rounding to eight bits per channel moves the hue by a fraction of a degree,
   * which is orders of magnitude below what an eye resolves — and far below the ~40° drift
   * this test exists to catch.
   */
  it('keeps the hue of the colour that was picked', () => {
    const ramp = deriveBrandRamp('#1A66FF')
    const source = hexToOklch('#1A66FF')?.hue ?? 0

    for (const step of [300, 400, 500, 600] as const) {
      const drift = Math.abs(
        (hexToOklch(ramp?.[step] ?? '')?.hue ?? 0) - source
      )

      expect(drift).toBeLessThan(1)
    }
  })

  /**
   * This used to assert "black on step 300", naming the `brand.solid` × `brand.contrast` pairing
   * in a comment and pinning two step numbers in the code. Both tokens have since moved — solid
   * to the chosen colour, contrast to a derived one — and the assertion would have gone on
   * passing while describing a pairing the theme no longer has.
   *
   * The guarantee now lives where the pairing does, in `deriveOnBrand`, and is asserted there.
   */
  it('keeps the foreground step legible on a dark canvas, for every colour', () => {
    for (const colour of COLOURS) {
      const ramp = deriveBrandRamp(colour)

      expect(
        contrastRatio(ramp?.[300] ?? BLACK, DARK_CANVAS)
      ).toBeGreaterThanOrEqual(AA)
    }
  })

  it('keeps the foreground step legible on a light canvas, for every colour', () => {
    for (const colour of COLOURS) {
      const ramp = deriveBrandRamp(colour)

      // `brand.fg` resolves to 800 in light mode; its dark-mode half is asserted above.
      expect(contrastRatio(ramp?.[800] ?? WHITE, WHITE)).toBeGreaterThanOrEqual(
        AA
      )
    }
  })

  /**
   * Breadcrumbs and section headings sit on the cream canvas at step 700, which is the tightest
   * pairing in the design system and therefore the one most likely to regress.
   */
  it('keeps step 700 legible on a light canvas, for every colour', () => {
    for (const colour of COLOURS) {
      const ramp = deriveBrandRamp(colour)

      expect(contrastRatio(ramp?.[700] ?? WHITE, WHITE)).toBeGreaterThanOrEqual(
        AA
      )
    }
  })

  /**
   * `brand.border` draws the boundary of an outline button and the edge of a bordered card —
   * what WCAG 2.2 §1.4.11 asks 3:1 of. It pointed at step 500 and gave 1.6:1 on white for every
   * colour including Communo's own, so the borders were there and nobody could see them.
   */
  it('keeps the border step visible against both canvases', () => {
    for (const colour of COLOURS) {
      const ramp = deriveBrandRamp(colour)

      // `brand.border` resolves to 700 in light mode and 400 in dark.
      expect(contrastRatio(ramp?.[700] ?? WHITE, WHITE)).toBeGreaterThanOrEqual(
        UI_COMPONENT
      )
      expect(
        contrastRatio(ramp?.[400] ?? BLACK, DARK_CANVAS)
      ).toBeGreaterThanOrEqual(UI_COMPONENT)
    }
  })

  /**
   * A grey carries almost no chroma, and the ramp must come out grey rather than inventing a
   * hue from the rounding noise of an achromatic colour.
   */
  it('leaves an achromatic colour achromatic', () => {
    const ramp = deriveBrandRamp('#2D3748')

    for (const step of BRAND_STEPS) {
      expect(hexToOklch(ramp?.[step] ?? '')?.chroma ?? 1).toBeLessThan(0.06)
    }
  })
})

describe('brandRampCssVariables', () => {
  it('emits nothing when there is no colour to apply', () => {
    expect(brandRampCssVariables(null)).toBe('')
    expect(brandRampCssVariables('not a colour')).toBe('')
  })

  it('writes the chosen tone rather than the derived one', () => {
    // Deriving regardless would put the default in the first HTML and the choice in the next
    // paint: a flash of the wrong label colour on every page load, which is the flash this whole
    // file exists to prevent, one layer in.
    const css = brandRampCssVariables('#FFDE59', '#3d3200')

    expect(css).toContain('--communo-brand-on-solid:#3d3200;')
    expect(css).not.toContain(
      `--communo-brand-on-solid:${deriveOnBrand('#FFDE59')};`
    )
  })

  it('falls back to the derived tone when none was chosen', () => {
    for (const chosen of [undefined, null, '', '   ']) {
      expect(brandRampCssVariables('#FFDE59', chosen)).toContain(
        `--communo-brand-on-solid:${deriveOnBrand('#FFDE59')};`
      )
    }
  })

  it('emits one custom property per step, named as the theme reads them', () => {
    const css = brandRampCssVariables('#1A66FF')

    for (const step of BRAND_STEPS) {
      expect(css).toContain(`--communo-brand-${step}:#`)
    }
  })
})

/**
 * The text colour a brand colour gets, and the promise it has to keep.
 *
 * The pairing this replaces — a pale ramp step under black text — was readable by construction:
 * the step was always light, so black was always safe. `brand.solid` now paints the colour an
 * administrator actually chose, which can be anything, so readability stopped being structural
 * and became something to compute and then assert.
 */
describe('deriveOnBrand', () => {
  it('is readable on the colour it was derived from, for every colour', () => {
    // The guarantee. A failure here is a network whose buttons cannot be read.
    for (const colour of COLOURS) {
      const onBrand = deriveOnBrand(colour)

      expect(onBrand).not.toBeNull()
      expect(contrastRatio(onBrand ?? WHITE, colour)).toBeGreaterThanOrEqual(AA)
    }
  })

  it('keeps the brand hue, so the text reads as related rather than borrowed', () => {
    // The point of deriving rather than picking black or white. A yellow gets a brown, an
    // orange a burnt tone — not the same black every other product uses.
    for (const colour of [
      '#FFDE59',
      '#F97316',
      '#16A34A',
      '#2563EB',
      '#EC4899',
    ]) {
      const source = hexToOklch(colour)
      const derived = hexToOklch(deriveOnBrand(colour) ?? WHITE)

      const drift = Math.abs((source?.hue ?? 0) - (derived?.hue ?? 0))

      expect(Math.min(drift, 360 - drift)).toBeLessThan(5)
      expect(derived?.chroma ?? 0).toBeGreaterThan(0.01)
    }
  })

  it('answers a grey for a colour that has no hue to keep', () => {
    // Not a failure — a near-black brand has no tint to echo, and the honest answer is the pale
    // grey the brief asked for rather than an invented hue.
    for (const colour of ['#111111', '#FFFFFF', '#000000']) {
      const derived = hexToOklch(deriveOnBrand(colour) ?? WHITE)

      expect(derived?.chroma ?? 1).toBeLessThan(0.01)
    }
  })

  it('offers four tones, two pale and two deep, best first', () => {
    // Four because the arithmetic and the eye disagree often enough that a single answer is
    // wrong for half the palette, and an administrator looking at the screen can settle it.
    for (const colour of COLOURS) {
      const options = deriveOnBrandOptions(colour)

      expect(options).toHaveLength(4)
      expect(options.filter((o) => o.tone === 'light')).toHaveLength(2)
      expect(options.filter((o) => o.tone === 'dark')).toHaveLength(2)

      const ratios = options.map((o) => o.ratio)
      expect([...ratios].sort((a, b) => b - a)).toEqual(ratios)
    }
  })

  it('always offers at least one tone that clears AA', () => {
    // The default is the first, so this is what a network gets for choosing nothing.
    for (const colour of COLOURS) {
      expect(
        deriveOnBrandOptions(colour)[0]?.ratio ?? 0
      ).toBeGreaterThanOrEqual(AA)
    }
  })

  it('grades each tone in the terms WCAG uses', () => {
    const [best] = deriveOnBrandOptions('#FFDE59')

    expect(best?.grade).toBe('aaa')
    expect(deriveOnBrandOptions('#FFDE59').at(-1)?.grade).toBe('poor')
  })

  it('reads a colour it has already derived from its cache', () => {
    // The search walks up to ninety candidate tones, each with a gamut fit, and runs on every
    // keystroke of the colour picker as well as on every server render.
    const first = deriveOnBrand('#0EA5A4')

    expect(deriveOnBrand('#0EA5A4')).toBe(first)
    expect(deriveOnBrand(' #0EA5A4 ')).toBe(first)
  })

  it('returns null rather than guessing', () => {
    for (const input of [
      null,
      undefined,
      '',
      'rebeccapurple',
      '#fff',
      '#12345g',
    ]) {
      expect(deriveOnBrand(input)).toBeNull()
      expect(deriveOnBrandOptions(input)).toEqual([])
    }
  })
})

/**
 * The brand colour used as ink rather than as a surface.
 *
 * The preview panel drew an outline button with the chosen colour as both border and label, which
 * for Communo's own yellow is 1.3:1 on the white panel — a control that is painted and cannot be
 * read, shown to an administrator as a faithful picture of their space. The picker is a free
 * colour wheel, so this was never a yellow problem: it is every pale colour, and a rule is the
 * only thing that covers a colour nobody has picked yet.
 */
describe('deriveBrandText', () => {
  it('is readable on a white canvas, for every colour', () => {
    for (const colour of COLOURS) {
      expect(
        contrastRatio(deriveBrandText(colour) ?? WHITE, WHITE)
      ).toBeGreaterThanOrEqual(AA)
    }
  })

  it('is readable on the dark canvas, for every colour', () => {
    for (const colour of COLOURS) {
      expect(
        contrastRatio(deriveBrandText(colour, 'dark') ?? BLACK, DARK_CANVAS)
      ).toBeGreaterThanOrEqual(AA)
    }
  })

  it('resolves to the same steps as the brand.fg token', () => {
    // The point of sharing them: a component painting from the theme and one painting from a raw
    // colour agree, instead of each having an opinion that drifts from the other.
    const ramp = deriveBrandRamp('#FFDE59')

    expect(deriveBrandText('#FFDE59')).toBe(ramp?.[800])
    expect(deriveBrandText('#FFDE59', 'dark')).toBe(ramp?.[300])
  })

  it('keeps the hue, so the ink still reads as the brand', () => {
    const source = hexToOklch('#2563EB')?.hue ?? 0
    const ink = hexToOklch(deriveBrandText('#2563EB') ?? WHITE)?.hue ?? 0

    expect(Math.abs(source - ink)).toBeLessThan(2)
  })

  it('returns null rather than guessing', () => {
    for (const input of [null, undefined, '', 'rebeccapurple', '#fff']) {
      expect(deriveBrandText(input)).toBeNull()
    }
  })
})
