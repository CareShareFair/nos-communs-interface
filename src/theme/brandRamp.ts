import { clampChroma, converter, formatHex, wcagContrast } from 'culori'

/**
 * Derives a full colour ramp from the single colour a network administrator picked.
 *
 * ## Why the ramp is derived rather than chosen
 *
 * The network colour picker is a free colour wheel: an admin can land on `#FFFF00`, on a
 * near-black grey, on anything. Building a ramp by naively lightening and darkening that hue
 * produces steps whose contrast against text is whatever the hue happened to give — readable
 * for some colours, illegible for others, and nobody finds out until a member with low vision
 * cannot read a button. A white label that breaks accessibility is a worse product than no
 * white label, especially when it is sold to public buyers who are held to WCAG by law.
 *
 * So the admin chooses a *hue*, not a ramp. Each step's **lightness is fixed** at the value
 * measured from the Communo yellow ramp it replaces, in OKLCH, where lightness is
 * perceptually uniform. The consequence is the guarantee: `brand.400` sits at the same
 * perceived lightness as `yellow.400` did, so every contrast pairing the design system already
 * relies on keeps holding, whatever colour was picked.
 *
 * Chroma follows the same ramp's *shape* — pale at the top, most saturated in the middle,
 * muted at the bottom — scaled to the chosen colour and then pulled back into sRGB, because a
 * vivid hue at a fixed lightness frequently lands outside what a screen can show.
 *
 * Hue alone is taken verbatim and held constant across the ramp. The Communo ramp actually
 * drifts (its dark steps turn brown, 96° down to 54°); reproducing that would impose yellow's
 * own drift on a blue, which is the one thing a brand colour must not do.
 *
 * ## Why the lightness curve is not monotonic
 *
 * `400` is measured *lighter* than `300` — an artefact of `#FFDE59`, the actual Communo yellow,
 * being a brighter colour than the ramp step above it. It is reproduced deliberately: the
 * promise is "the same contrast ratios as today", and smoothing the curve here would quietly
 * change how every existing `brand.400` surface reads.
 */

export const BRAND_STEPS = [
  50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950,
] as const

export type BrandStep = (typeof BRAND_STEPS)[number]

/**
 * Lightness and relative chroma of each step, measured from the ramp actually in use:
 * Communo's own `yellow.50`–`700` (`src/theme/tokens/colors.ts`) plus Chakra's `800`–`950`,
 * which the deep merge supplies and which the semantic `fg`/`subtle` steps point at.
 *
 * `chroma` is expressed relative to step 400, the brand anchor, so the chosen colour's own
 * saturation sets the scale and the ramp keeps yellow's silhouette rather than its intensity.
 */
const RAMP_PROFILE: Record<BrandStep, { lightness: number; chroma: number }> = {
  50: { lightness: 0.9866, chroma: 0.1487 },
  100: { lightness: 0.9621, chroma: 0.4056 },
  200: { lightness: 0.9211, chroma: 0.7614 },
  300: { lightness: 0.8945, chroma: 0.9522 },
  400: { lightness: 0.9045, chroma: 1.0 },
  500: { lightness: 0.835, chroma: 1.093 },
  600: { lightness: 0.7123, chroma: 0.8598 },
  700: { lightness: 0.5385, chroma: 0.7103 },
  800: { lightness: 0.421, chroma: 0.5878 },
  900: { lightness: 0.2857, chroma: 0.4187 },
  950: { lightness: 0.2134, chroma: 0.2851 },
}

/** Chroma of `yellow.400`, the reference the relative profile above is scaled against. */
const ANCHOR_CHROMA = 0.1526

const HEX_PATTERN = /^#[0-9a-f]{6}$/i

/**
 * The colour maths, from culori rather than from this file.
 *
 * All of it used to live here: the sRGB transfer functions, Ottosson's OKLab matrices in both
 * directions, an in-gamut predicate and a chroma bisection. Reimplementing a colour space is a
 * thing one does once and then maintains forever, and the repo had drifted into keeping the WCAG
 * luminance formula in three separate places while it was at it.
 *
 * `clampChroma` replaces the hand-rolled bisection and makes the same promise for the same
 * reason: reduce chroma until the colour fits, never clip the channels, because clipping moves
 * both hue and lightness and those are precisely what this module guarantees.
 */
const toOklch = converter('oklch')

interface Oklch {
  lightness: number
  chroma: number
  hue: number
}

/** sRGB hex to OKLCH. Returns null for anything that is not a `#rrggbb` string. */
export const hexToOklch = (hex: string): Oklch | null => {
  if (!HEX_PATTERN.test(hex)) return null

  const colour = toOklch(hex)
  if (colour === undefined) return null

  return {
    lightness: colour.l,
    chroma: colour.c,
    // culori leaves hue undefined for a grey, where it is genuinely meaningless. Zero keeps the
    // shape of the type honest and costs nothing: at chroma zero every hue renders the same.
    hue: colour.h ?? 0,
  }
}

/**
 * OKLCH to `#rrggbb`, pulled into sRGB by reducing chroma at constant lightness and hue.
 *
 * Exported for the neutral ramp next door, which derives its own steps the same way and must
 * round them the same way: two spellings of this would put the brand and the greys a quantisation
 * step apart for no reason anybody could see but a test could.
 */
export const toHex = ({ lightness, chroma, hue }: Oklch): string =>
  formatHex(
    clampChroma({ mode: 'oklch', l: lightness, c: chroma, h: hue }, 'oklch')
  )

/**
 * The eleven brand shades for a network's colour, as `#rrggbb`.
 *
 * Hex rather than `oklch()` on purpose: the values are embedded in server-rendered HTML and
 * read back by contrast assertions in tests, and hex is the form both of those handle without
 * a colour parser.
 *
 * Returns null for a colour this cannot read, which the caller treats as "no branding" and
 * falls back to Communo's own ramp — a network with a malformed colour should look like
 * Communo, not like a broken page.
 */
export const deriveBrandRamp = (
  primaryColor: string | null | undefined
): Record<BrandStep, string> | null => {
  if (!primaryColor) return null

  const source = hexToOklch(primaryColor.trim())
  if (source === null) return null

  const scale = source.chroma / ANCHOR_CHROMA

  return BRAND_STEPS.reduce(
    (ramp, step) => {
      const profile = RAMP_PROFILE[step]

      ramp[step] = toHex({
        lightness: profile.lightness,
        chroma: profile.chroma * scale * ANCHOR_CHROMA,
        hue: source.hue,
      })

      return ramp
    },
    {} as Record<BrandStep, string>
  )
}

/**
 * How readable a label is on the brand colour, in the terms WCAG uses.
 *
 * Named rather than left as a number because the number alone does not say what to do with it,
 * and this is shown to an administrator choosing between tones.
 */
export type OnBrandGrade = 'aaa' | 'aa' | 'ui' | 'poor'

export interface OnBrandOption {
  /** `#rrggbb`, the label colour itself. */
  hex: string
  /** WCAG 2.2 contrast against the brand colour, rounded to one decimal. */
  ratio: number
  grade: OnBrandGrade
  tone: 'light' | 'dark'
}

/**
 * The label colours a brand colour can wear, ordered best-first.
 *
 * ## Why a choice rather than an answer
 *
 * Because the arithmetic and the eye disagree, and neither is wrong. On a vivid green, black
 * measurably beats white — and a near-black label on a vivid green looks wrong to everyone who
 * sees it, because the convention for a saturated brand colour is a pale label. On Communo's own
 * yellow the convention inverts: a pale label there is 1.3:1, an absence rather than a
 * compromise, and the dark tone is both the readable choice and the expected one.
 *
 * A single rule has to pick one of those instincts and be wrong for half the palette. So the
 * derivation offers four tones — two pale, two deep — with what each actually measures, and lets
 * the person looking at the screen decide. The first is the best-scoring one, which is what gets
 * used when nobody chooses.
 *
 * ## The four tones
 *
 * Fixed lightnesses rather than a search, so the four are always genuinely different from one
 * another and always two of each kind. A walk outward stopping at a threshold gives whichever
 * tone happens to clear it first, which for the pale direction is the *darkest* pale tone — on a
 * blue, a muddy `#b5c7e7` at 3.0:1 where `#f0f5ff` sits right there at 4.7:1.
 *
 * The hue is the brand's throughout, so every option reads as related. A pale label carries less
 * of it: at high lightness a strong chroma stops reading as text and becomes a wash of colour.
 *
 * Returns an empty array for a colour this cannot read, so the caller falls back to the token's
 * own default rather than to a broken page.
 */
export const deriveOnBrandOptions = (
  primaryColor: string | null | undefined
): OnBrandOption[] => {
  if (!primaryColor) return []

  const hex = primaryColor.trim()
  const cached = optionsCache.get(hex)
  if (cached !== undefined) return cached

  const source = hexToOklch(hex)
  if (source === null) return []

  const options = TONES.map(({ lightness, tone, stretch }) => {
    const chroma =
      tone === 'light'
        ? Math.min(source.chroma * PALE_TINT_SHARE, PALE_TINT_CEILING)
        : Math.min(source.chroma * TINT_SHARE, TINT_CEILING)

    const at = (value: number) =>
      toHex({ lightness: value, chroma, hue: source.hue })

    // The two outer tones keep walking until they clear AA, because a fixed anchor is a guess
    // about a hue it has not seen: on `#1A66FF` the pale anchor stops at 4.4, a rounding error
    // short, while pure white sits above 5. Only the outer pair stretches — the inner pair is
    // there to be *different*, and letting it slide would collapse the four into two.
    let candidate = at(lightness)
    if (stretch) {
      for (let step = 1; step <= 20; step++) {
        if (wcagContrast(candidate, hex) >= AA) break

        const reach =
          tone === 'light'
            ? Math.min(1, lightness + step * 0.005)
            : Math.max(0, lightness - step * 0.008)

        candidate = at(reach)
      }
    }

    const ratio = wcagContrast(candidate, hex)

    return {
      hex: candidate,
      ratio: Math.round(ratio * 10) / 10,
      grade: grade(ratio),
      tone,
    }
  }).sort((a, b) => b.ratio - a.ratio)

  remember(hex, options)

  return options
}

/**
 * The label colour to use when nobody has chosen one: the best-scoring of the four.
 *
 * Null for a colour this cannot read, like its neighbours in this file.
 */
export const deriveOnBrand = (
  primaryColor: string | null | undefined
): string | null => deriveOnBrandOptions(primaryColor)[0]?.hex ?? null

/**
 * Two pale, two deep, at lightnesses far enough apart to be worth choosing between.
 *
 * The pale pair is a near-white and a tint with some colour left in it; the deep pair is a rich
 * tone and one close to black. Between them they cover what any brand colour can sensibly wear.
 */
const TONES = [
  { lightness: 0.97, tone: 'light' as const, stretch: true },
  { lightness: 0.86, tone: 'light' as const, stretch: false },
  { lightness: 0.32, tone: 'dark' as const, stretch: false },
  { lightness: 0.16, tone: 'dark' as const, stretch: true },
]

/** WCAG 2.2 §1.4.3 (normal text), §1.4.6 (enhanced) and §1.4.11 (interface components). */
const AA = 4.5
const AAA = 7
const UI_COMPONENT = 3

const grade = (ratio: number): OnBrandGrade => {
  if (ratio >= AAA) return 'aaa'
  if (ratio >= AA) return 'aa'
  if (ratio >= UI_COMPONENT) return 'ui'

  return 'poor'
}

/**
 * How much of the brand's own colour a label keeps.
 *
 * A share of the source's chroma, so a muted brand yields a muted label, capped so a vivid one
 * does not produce text that competes with the surface it sits on. The pale pair keeps less: up
 * there a strong chroma reads as a wash of colour rather than as text.
 */
const TINT_SHARE = 0.6
const TINT_CEILING = 0.09
const PALE_TINT_SHARE = 0.35
const PALE_TINT_CEILING = 0.05

/**
 * Derivations already made, keyed by the colour that produced them.
 *
 * Four gamut fits and four contrast computations is nothing once and visible when it runs on
 * every keystroke of the colour picker and every server render. The function is pure, so a colour
 * seen twice answers from here.
 *
 * Bounded because the server shares one process across every tenant, and an unbounded map keyed
 * by user input is a slow leak. Sixty-four is far more than the number of distinct brand colours
 * one process will meet; eviction is oldest-first, which for this access pattern is as good as
 * anything cleverer.
 */
const optionsCache = new Map<string, OnBrandOption[]>()
const CACHE_LIMIT = 64

const remember = (hex: string, options: OnBrandOption[]): void => {
  if (optionsCache.size >= CACHE_LIMIT) {
    const oldest = optionsCache.keys().next()
    if (!oldest.done) optionsCache.delete(oldest.value)
  }

  optionsCache.set(hex, options)
}

/**
 * The brand colour, written as text on a neutral canvas.
 *
 * Not the colour itself, which is the mistake this exists to stop making. A brand colour is
 * chosen to be a *surface* — a button, a banner, a filled badge — and a pale one is invisible as
 * text: Communo's own yellow on white is 1.3:1, and an outline button drawn in it has a label
 * and a border nobody can see. The picker is a free colour wheel, so this is not a case to
 * handle but the general one.
 *
 * The answer is the ramp, which already guarantees it. Step 800 sits at a fixed lightness of
 * 0.421 whatever hue was picked, and step 300 at 0.894 — measured against white and against the
 * dark canvas respectively, by tests that have been in this file since the ramp was written.
 * That is the whole point of deriving the ramp at fixed luminances: the guarantee holds for a
 * colour nobody has seen yet.
 *
 * The same two steps `brand.fg` resolves to, so a component painting from the theme and one
 * painting from a raw colour — a preview, a card wearing a network's own hue — agree rather than
 * drifting.
 */
export const deriveBrandText = (
  primaryColor: string | null | undefined,
  appearance: 'light' | 'dark' = 'light'
): string | null => {
  const ramp = deriveBrandRamp(primaryColor)
  if (ramp === null) return null

  return appearance === 'dark' ? ramp[300] : ramp[800]
}

/**
 * The ramp as the CSS custom properties the theme's `brand.*` tokens read.
 *
 * Returns an empty string when there is nothing to override, so the caller can drop it into a
 * `<style>` unconditionally and a non-branded page emits no rule at all.
 */
export const brandRampCssVariables = (
  primaryColor: string | null | undefined,
  /** The label tone the network chose, if it chose one. Empty or absent derives the default. */
  primaryTextColor?: string | null
): string => {
  const ramp = deriveBrandRamp(primaryColor)
  if (ramp === null) return ''

  const variables = BRAND_STEPS.map(
    (step) => `--communo-brand-${step}:${ramp[step]};`
  )

  // The two beside the ramp: the colour as it was chosen, and the label written on it. `base` is
  // what `brand.solid` paints with — the ramp's own steps are all fixed-lightness derivations,
  // so none of them is the colour an administrator picked, and a button wearing step 300 is a
  // pastel of their brand rather than their brand.
  const base = primaryColor?.trim()
  if (base !== undefined && base !== '')
    variables.push(`--communo-brand-base:${base};`)

  // The stored tone wins over the derived one. Deriving here regardless would put the default in
  // the first HTML and the choice in the next paint, which is a flash of the wrong label colour
  // on every page load — exactly the flash this whole file exists to prevent, one layer in.
  const chosen = primaryTextColor?.trim()
  const onSolid =
    chosen !== undefined && chosen !== '' ? chosen : deriveOnBrand(primaryColor)

  if (onSolid !== null) variables.push(`--communo-brand-on-solid:${onSolid};`)

  return variables.join('')
}
