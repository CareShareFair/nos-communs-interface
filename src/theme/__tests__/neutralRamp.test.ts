import { describe, expect, it } from 'vitest'

import { hexToOklch } from '@/theme/brandRamp'
import {
  assessCanvas,
  CANVAS_BOUNDS,
  DEFAULT_CANVAS,
  deriveNeutralRamp,
  deriveNeutralSurfaces,
  NEUTRAL_STEPS,
  neutralRampCss,
  neutralRampVariables,
} from '@/theme/neutralRamp'

/** The shipped greys, which the derivation has to reproduce and then generalise. */
const SHIPPED = {
  50: '#fafafa',
  100: '#edf2f7',
  200: '#e2e8f0',
  300: '#cbd5e0',
  400: '#a0aec0',
  500: '#718096',
  600: '#4a5568',
  700: '#2d3748',
  800: '#1a202c',
  900: '#171923',
  950: '#111111',
} as const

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

const AA = 4.5

/** The colours an administrator can actually reach, plus the two extremes a picker invites. */
const LIGHT_CANVASES = [
  DEFAULT_CANVAS.light,
  '#FFFFFF',
  '#F4F5F7',
  '#F5F0E6',
  '#EEF3F9',
  '#E4DFCF',
] as const

const DARK_CANVASES = [
  DEFAULT_CANVAS.dark,
  '#07080A',
  '#050A1A',
  '#000000',
  '#3C273A',
  '#223426',
] as const

describe('deriveNeutralRamp', () => {
  it('refuses anything that is not a six-digit hex colour', () => {
    for (const input of [null, undefined, '', 'gainsboro', '#fff', '#12345g']) {
      expect(deriveNeutralRamp(input)).toBeNull()
    }
  })

  it('produces every step as a renderable sRGB hex', () => {
    for (const canvas of [...LIGHT_CANVASES, ...DARK_CANVASES]) {
      const ramp = deriveNeutralRamp(canvas)

      expect(ramp).not.toBeNull()
      for (const step of NEUTRAL_STEPS) {
        expect(ramp?.[step]).toMatch(/^#[0-9a-f]{6}$/)
      }
    }
  })

  /**
   * The guarantee the whole feature rests on, and the reason the ramp is derived rather than
   * chosen: a step's lightness does not depend on the canvas. Every contrast pairing the design
   * system already relies on keeps holding, whichever colour an administrator typed.
   */
  it('holds each step at the lightness of the grey it replaces', () => {
    for (const canvas of [...LIGHT_CANVASES, ...DARK_CANVASES]) {
      const ramp = deriveNeutralRamp(canvas)

      for (const step of NEUTRAL_STEPS) {
        const shipped = hexToOklch(SHIPPED[step])?.lightness ?? -1
        const derived = hexToOklch(ramp?.[step] ?? '')?.lightness ?? -2

        expect(derived).toBeCloseTo(shipped, 2)
      }
    }
  })

  /**
   * The slate the application has always used *is* `gray.700`, so asking the derivation for it
   * has to give back the ramp the product shipped with. If this drifts, a network that types the
   * default by hand gets a different product from one that leaves the field empty.
   */
  it('reproduces the shipped greys from the slate they were drawn around', () => {
    const ramp = deriveNeutralRamp(DEFAULT_CANVAS.dark)

    expect(ramp?.[700]).toBe(DEFAULT_CANVAS.dark.toLowerCase())

    for (const step of NEUTRAL_STEPS) {
      // Within a hair: the chroma of the middle steps is capped by the canvas, which is what
      // keeps a vivid canvas from turning the greys into a wash of colour.
      expect(contrastRatio(ramp?.[step] ?? '', SHIPPED[step])).toBeLessThan(
        1.15
      )
    }
  })

  it('takes the hue of the canvas, so the greys agree with the page', () => {
    const warm = deriveNeutralRamp('#FEFAEB')
    const cool = deriveNeutralRamp('#EEF3F9')

    const warmHue = hexToOklch(warm?.[600] ?? '')?.hue ?? 0
    const coolHue = hexToOklch(cool?.[600] ?? '')?.hue ?? 0

    expect(Math.abs(warmHue - (hexToOklch('#FEFAEB')?.hue ?? 0))).toBeLessThan(
      2
    )
    expect(Math.abs(coolHue - (hexToOklch('#EEF3F9')?.hue ?? 0))).toBeLessThan(
      2
    )
  })

  it('leaves an achromatic canvas achromatic', () => {
    for (const canvas of ['#FFFFFF', '#000000', '#808080']) {
      const ramp = deriveNeutralRamp(canvas)

      for (const step of NEUTRAL_STEPS) {
        expect(hexToOklch(ramp?.[step] ?? '')?.chroma ?? 1).toBeLessThan(0.005)
      }
    }
  })

  /**
   * The pairings the application actually writes: near-black body text on a light canvas, the
   * pale steps on a dark one. Both have to clear AA for every canvas inside the bounds.
   */
  it('keeps body text legible on any canvas within bounds', () => {
    for (const canvas of LIGHT_CANVASES) {
      const ramp = deriveNeutralRamp(canvas)

      expect(contrastRatio(ramp?.[800] ?? '', canvas)).toBeGreaterThanOrEqual(
        AA
      )
      expect(contrastRatio(ramp?.[600] ?? '', canvas)).toBeGreaterThanOrEqual(
        AA
      )
    }

    for (const canvas of DARK_CANVASES) {
      const ramp = deriveNeutralRamp(canvas)

      expect(contrastRatio(ramp?.[200] ?? '', canvas)).toBeGreaterThanOrEqual(
        AA
      )
      expect(contrastRatio(ramp?.[300] ?? '', canvas)).toBeGreaterThanOrEqual(
        AA
      )
    }
  })
})

describe('deriveNeutralSurfaces', () => {
  it('gives back the surfaces the product ships with, for the canvases it ships with', () => {
    const light = deriveNeutralSurfaces(DEFAULT_CANVAS.light, 'light')

    expect(light?.canvas).toBe(DEFAULT_CANVAS.light.toLowerCase())
    // The cream page carries white cards, which is the design system's own card model.
    expect(light?.panel).toBe('#ffffff')
    expect(light?.header).toBe(light?.panel)

    const dark = deriveNeutralSurfaces(DEFAULT_CANVAS.dark, 'dark')

    expect(dark?.canvas).toBe(DEFAULT_CANVAS.dark.toLowerCase())
    // gray.800 and gray.900 to within a hair, which is what the hard-coded cards still use.
    expect(contrastRatio(dark?.panel ?? '', SHIPPED[800])).toBeLessThan(1.08)
    expect(contrastRatio(dark?.header ?? '', SHIPPED[900])).toBeLessThan(1.08)
  })

  it('separates the panel from the canvas, whatever the canvas', () => {
    for (const canvas of LIGHT_CANVASES) {
      const surfaces = deriveNeutralSurfaces(canvas, 'light')
      const gap = Math.abs(
        (hexToOklch(surfaces?.panel ?? '')?.lightness ?? 0) -
          (hexToOklch(canvas)?.lightness ?? 0)
      )

      // White is the exception it cannot fix: there is nothing above it, so the design system's
      // borders do the separating. `assessCanvas` says so rather than pretending otherwise.
      if (canvas !== '#FFFFFF') {
        expect(gap).toBeGreaterThan(0.005)
        expect(contrastRatio(surfaces?.panel ?? '', canvas)).toBeGreaterThan(
          1.01
        )
      }
    }

    for (const canvas of DARK_CANVASES) {
      const surfaces = deriveNeutralSurfaces(canvas, 'dark')
      const panel = hexToOklch(surfaces?.panel ?? '')?.lightness ?? 0
      const header = hexToOklch(surfaces?.header ?? '')?.lightness ?? 0
      const page = hexToOklch(canvas)?.lightness ?? 0

      // Contrast, not lightness distance. An OKLCH gap reads as a comfortable separation in the
      // midtones and as nothing at all near black, where the scale compresses: an earlier version
      // of this derivation put a card at #020305 on a #0F1115 page — 1.1:1, a card drawn and
      // invisible — and passed a test that only measured the gap.
      // 1.2 is the floor, not the target: the shipped dark theme separates its own cards by
      // 1.31, and contrast ratios compress towards black however the colours are chosen.
      expect(contrastRatio(surfaces?.panel ?? '', canvas)).toBeGreaterThan(1.2)
      expect(contrastRatio(surfaces?.header ?? '', canvas)).toBeGreaterThan(1.2)
      // The chrome and the cards sit closer to each other than either does to the page, by
      // design: 1.04 is what `gray.800` and `gray.900` already measure against each other.
      expect(
        contrastRatio(surfaces?.header ?? '', surfaces?.panel ?? '')
      ).toBeGreaterThan(1.04)

      // And the header is always the one further from the page, whichever direction that is.
      expect(Math.abs(page - header)).toBeGreaterThan(Math.abs(page - panel))
    }
  })

  /**
   * The case the derivation was rewritten for, named so it cannot come back quietly.
   *
   * A near-black page is the second thing every network tries after the default, and offsetting
   * downwards from it produced cards at 1.1:1 — while the components that hard-code `gray.800`
   * carried on rendering at a lightness that stayed perfectly visible. Invisible, and invisible
   * inconsistently.
   */
  it('keeps a card visible on a near-black page', () => {
    for (const canvas of ['#07080A', '#050A1A', '#000000']) {
      const surfaces = deriveNeutralSurfaces(canvas, 'dark')

      expect(contrastRatio(surfaces?.panel ?? '', canvas)).toBeGreaterThan(1.2)
    }
  })

  /**
   * And the default page still wears exactly what it wears today, which is the promise that a
   * network typing the shipped slate by hand gets the product it would have got by leaving the
   * field alone.
   */
  it('leaves the shipped dark page on its shipped surfaces', () => {
    const surfaces = deriveNeutralSurfaces(DEFAULT_CANVAS.dark, 'dark')

    expect(contrastRatio(surfaces?.panel ?? '', SHIPPED[800])).toBeLessThan(
      1.02
    )
    expect(contrastRatio(surfaces?.header ?? '', SHIPPED[900])).toBeLessThan(
      1.02
    )
  })

  it('refuses a canvas it cannot read', () => {
    expect(deriveNeutralSurfaces(null, 'light')).toBeNull()
    expect(deriveNeutralSurfaces('nope', 'dark')).toBeNull()
  })
})

describe('assessCanvas', () => {
  it('passes the colours the screen offers', () => {
    for (const canvas of LIGHT_CANVASES) {
      expect(assessCanvas(canvas, 'light')?.verdict).toBe(
        canvas === '#FFFFFF' ? 'border-only' : 'ok'
      )
    }
  })

  it('names a canvas that belongs to the other colour mode', () => {
    expect(assessCanvas(DEFAULT_CANVAS.dark, 'light')?.verdict).toBe('too-dark')
    expect(assessCanvas('#808080', 'light')?.verdict).toBe('too-dark')
    expect(assessCanvas(DEFAULT_CANVAS.light, 'dark')?.verdict).toBe(
      'too-light'
    )
    expect(assessCanvas('#808080', 'dark')?.verdict).toBe('too-light')
  })

  /**
   * A hundred or so cards in the product still name `gray.800` instead of `bg.panel`. A dark
   * canvas landing on that same step makes them disappear, which is worth a warning and not a
   * refusal: the fix is in those components, not in the colour somebody chose.
   */
  it('warns when a dark canvas sits where the hard-coded cards sit', () => {
    // Both steps the product hard-codes for cards, not just the one.
    expect(assessCanvas('#1A202C', 'dark')?.verdict).toBe('low-separation')
    expect(assessCanvas('#171923', 'dark')?.verdict).toBe('low-separation')
    expect(assessCanvas(DEFAULT_CANVAS.dark, 'dark')?.verdict).toBe('ok')
    expect(assessCanvas('#07080A', 'dark')?.verdict).toBe('ok')
  })

  it('agrees with the bounds it publishes', () => {
    expect(assessCanvas('#FFFFFF', 'light')?.luminance).toBeGreaterThan(
      CANVAS_BOUNDS.light.minLuminance
    )
    expect(assessCanvas('#000000', 'dark')?.luminance).toBeLessThan(
      CANVAS_BOUNDS.dark.maxLuminance
    )
    expect(assessCanvas('not a colour', 'light')).toBeNull()
  })

  /**
   * The gate is the one the API applies, on the quantity the API measures.
   *
   * Bounding on OKLCH lightness instead put the two sides at odds over the pale saturated end of
   * the cube: a sky blue readable at 13:1 was refused here and accepted there, and a pastel pink
   * was accepted here and rejected on save, after the page had already repainted.
   */
  it('accepts a pale saturated colour that carries black text', () => {
    // #9BD5F1: OKLCH lightness 0.843, below the old bound; luminance 0.609, and 13.2:1 under
    // black. The API stores it, so the screen has no business refusing it.
    expect(assessCanvas('#9BD5F1', 'light')?.verdict).toBe('ok')
    expect(contrastRatio('#000000', '#9BD5F1')).toBeGreaterThan(AA)
  })

  /**
   * `fg.muted` is `gray.400` in dark mode — every secondary label on the page. At the ceiling
   * first written (luminance 0.07) an ordinary brown measured 3.87:1 against it.
   */
  it('keeps secondary labels legible at the dark ceiling', () => {
    for (const canvas of ['#653C24', '#3A4B14', '#283E8C', ...DARK_CANVASES]) {
      const assessment = assessCanvas(canvas, 'dark')

      if (assessment?.verdict === 'too-light') continue

      const ramp = deriveNeutralRamp(canvas)
      expect(contrastRatio(ramp?.[400] ?? '', canvas)).toBeGreaterThanOrEqual(
        AA
      )
    }
  })
})

describe('neutralRampVariables', () => {
  it('names every custom property the theme reads', () => {
    const variables = neutralRampVariables('#F4F5F7', 'light')

    for (const step of NEUTRAL_STEPS) {
      expect(variables?.[`--communo-neutral-${step}`]).toMatch(/^#[0-9a-f]{6}$/)
    }

    expect(variables?.['--communo-canvas']).toBe('#f4f5f7')
    expect(variables?.['--communo-panel']).toMatch(/^#[0-9a-f]{6}$/)
    expect(variables?.['--communo-header']).toMatch(/^#[0-9a-f]{6}$/)
  })

  it('answers nothing for a colour it cannot read', () => {
    expect(neutralRampVariables(null, 'light')).toBeNull()
  })
})

describe('neutralRampCss', () => {
  it('emits nothing when neither mode was chosen', () => {
    expect(neutralRampCss(null, null)).toBe('')
    expect(neutralRampCss('not a colour', undefined)).toBe('')
  })

  /**
   * The two halves have to land under the selectors Chakra actually reads, or the preview panel —
   * which renders a dark subtree inside a light page — would show the wrong surfaces.
   */
  it('scopes each mode to the selector Chakra conditions on', () => {
    const css = neutralRampCss('#FFFFFF', '#0F1115')

    expect(css).toContain(':root:not(.dark),.light{')
    expect(css).toContain('.dark,.dark .chakra-theme:not(.light){')
    expect(css).toContain('--communo-canvas:#ffffff')
    expect(css).toContain('--communo-canvas:#0f1115')
  })

  /**
   * The half that was not chosen must not be painted by the half that was.
   *
   * `:root` matches `<html class="dark">` too — next-themes sets the mode as a class — so a light
   * block scoped to `:root` alone reaches dark mode, where the token reads it and paints a white
   * page under near-white text. Chakra emits the same selector and gets away with it because it
   * always emits both halves; this emits one when a network filled one field.
   */
  it('keeps a light-only page out of dark mode', () => {
    const css = neutralRampCss('#FFFFFF', null)

    expect(css).toContain('--communo-canvas:#ffffff')
    expect(css).not.toContain('.dark,')
    // The light block excludes the dark document, or the dark tokens read it as their own.
    expect(css).toMatch(/:root:not\(\.dark\)\s*,\s*\.light\{/)
  })

  it('keeps a dark-only page out of light mode', () => {
    const css = neutralRampCss(null, '#0F1115')

    expect(css).toContain('--communo-canvas:#0f1115')
    expect(css).not.toContain(':root')
  })

  it('writes nothing a stylesheet could not parse', () => {
    const css = neutralRampCss('#FFFFFF', '#0F1115')

    expect(css).not.toMatch(/[<>;]\s*[a-z]+\s*\{/i)
    expect(css.match(/\{/g)?.length).toBe(css.match(/\}/g)?.length)
  })
})
