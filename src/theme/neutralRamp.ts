import { hexToOklch, toHex } from './brandRamp'

/**
 * Derives every neutral surface in the application from the one colour a network chose: its page.
 *
 * ## Why the page, and why only the page
 *
 * A brand colour paints buttons, tabs and focus rings — the tenth of the screen that is an
 * accent. The other nine tenths are the canvas, the cards on it, the header above them and the
 * greys of every label in between, and until now those were Communo's: warm cream and a bluish
 * slate, on a space someone had bought to look like theirs.
 *
 * Offering the nine as nine fields would be offering an administrator nine chances to make text
 * unreadable. So one field per colour mode, and everything else is derived here — the same
 * bargain {@link deriveBrandRamp} makes, for the same reason.
 *
 * ## The guarantee
 *
 * Each of the eleven steps keeps the **lightness of the grey it replaces**, measured in OKLCH,
 * where lightness is perceptually uniform. Only hue and chroma follow the canvas. So `neutral.800`
 * is as dark as `gray.800` was, whichever colour was picked, and every contrast pairing the design
 * system already relies on keeps holding — including the hundred or so components that still name
 * `gray.800` directly rather than a semantic token.
 *
 * Chroma is capped twice: by the canvas's own, so a near-grey page yields near-grey text, and by
 * the step's, so a vivid page does not turn the whole interface into a wash of colour. A canvas
 * with no chroma at all yields the neutral greys, exactly.
 *
 * ## Both modes, in the first byte of HTML
 *
 * {@link neutralRampCss} emits the two halves under the selectors Chakra conditions on, so the
 * server can inline them once and a dark subtree inside a light page — the branding screen's own
 * preview — reads the right half without knowing any of this exists.
 */

export const NEUTRAL_STEPS = [
  50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950,
] as const

export type NeutralStep = (typeof NEUTRAL_STEPS)[number]

export type Appearance = 'light' | 'dark'

/** What the application wears when a network has chosen nothing: cream, and the bluish slate. */
export const DEFAULT_CANVAS: Record<Appearance, string> = {
  light: '#FEFAEB',
  dark: '#2D3748',
}

/**
 * How far a canvas may travel before it stops being a canvas for its colour mode.
 *
 * Body text is near-black in light and near-white in dark, for every network — those two are what
 * the design system's contrast is built on and they are not per-tenant. A slate canvas in the
 * light slot is therefore not an unusual look, it is black on slate.
 *
 * ## Luminance, not lightness, and the same two numbers as the API
 *
 * The derivation below thinks in OKLCH, where lightness is perceptually uniform, and the obvious
 * thing was to bound the canvas there too. It disagrees with the server. The two orderings match
 * for greys and diverge for saturated colours, so a pale sky blue at L 0.84 — 13:1 under black
 * text, perfectly readable — was refused by this screen and accepted by the API, while a handful
 * of pastel pinks passed here and came back as a server error after the page had already
 * repainted. Three per cent of the colour cube, all of it the pale saturated end an administrator
 * actually reaches for.
 *
 * So the gate is WCAG relative luminance, which is what contrast is defined on and what the API
 * measures. OKLCH stays where it belongs: deriving the surfaces, and describing the two softer
 * notes below, which are about *separation between surfaces* rather than about readability.
 *
 * The dark ceiling is 0.053 rather than the 0.07 first written. At 0.07, `fg.muted` — `gray.400`,
 * the colour of every secondary label in dark mode — measures 3.87:1 against the page, a provable
 * AA failure reachable with an ordinary brown or navy. 0.053 puts the worst case back over 4.5.
 */
export const CANVAS_BOUNDS = {
  light: { minLuminance: 0.6 },
  dark: { maxLuminance: 0.053 },
} as const

/**
 * Lightness and chroma of each shipped grey, measured from `tokens/colors.ts`.
 *
 * `lightness` is reproduced verbatim — that is the guarantee. `chromaCap` is the shipped step's
 * own chroma, used as a ceiling rather than a target: it is what keeps the derived ramp as
 * restrained as the one it replaces.
 */
const NEUTRAL_PROFILE: Record<
  NeutralStep,
  { lightness: number; chromaCap: number }
> = {
  50: { lightness: 0.9851, chromaCap: 0.004 },
  100: { lightness: 0.9588, chromaCap: 0.0086 },
  200: { lightness: 0.9288, chromaCap: 0.0126 },
  300: { lightness: 0.8687, chromaCap: 0.0187 },
  400: { lightness: 0.7457, chromaCap: 0.0304 },
  500: { lightness: 0.5956, chromaCap: 0.0381 },
  600: { lightness: 0.4474, chromaCap: 0.0343 },
  700: { lightness: 0.3351, chromaCap: 0.0331 },
  800: { lightness: 0.2433, chromaCap: 0.0247 },
  900: { lightness: 0.2161, chromaCap: 0.0199 },
  950: { lightness: 0.1776, chromaCap: 0.006 },
}

/**
 * How far a light-mode card sits above its page: cream to white, which is 0.016.
 *
 * Small by nature, and the design system knows it — light surfaces are told apart by their border
 * as much as by their colour, which is the card model the product already draws.
 */
const LIGHT_PANEL_OFFSET = 0.0158

/**
 * Where a dark card sits: at `neutral.800`, the step the product's own cards have always used.
 *
 * Anchoring to a lightness rather than offsetting from the page is what makes this survive a
 * near-black canvas. An offset does not: OKLCH lightness compresses brutally at the bottom, so
 * "0.09 below the page" turns #0F1115 into #020305 — a card drawn, and invisible. Worse, it is
 * invisible *inconsistently*, because the hundred-odd components that still hard-code `gray.800`
 * would have carried on rendering at this exact lightness and stayed perfectly visible.
 *
 * The anchor also gives the default page back exactly what it wears today: `gray.700` is 0.0918
 * away from `gray.800`, so it clears the gap below and the card lands on the shipped shade.
 */
const DARK_PANEL_LIGHTNESS = NEUTRAL_PROFILE[800].lightness

/**
 * How far a surface is pushed off the page when the anchor lands too close to it.
 *
 * Not a number anybody chose: it is the distance the product already puts between its dark shell
 * and its cards, `gray.700` to `gray.800`. Using exactly that is what makes the two branches meet
 * — the shipped page is exactly this far from the anchor, so it takes the anchor and lands on the
 * shade it already wears — and it means a near-black page gets the separation the design was
 * drawn with rather than one invented for it.
 *
 * The push goes away from the page in whichever direction has room: below it on a page lighter
 * than the anchor, above it on a darker one. Both are layouts the product already contains.
 */
const MIN_SURFACE_GAP =
  NEUTRAL_PROFILE[700].lightness - NEUTRAL_PROFILE[800].lightness

/**
 * The header sits a little further from the page than the cards do, in the same direction.
 *
 * A share of the gap rather than a second anchor, so the chrome keeps its relationship to the
 * cards whatever the page: at the default that share reproduces `gray.900` to three decimals. The
 * cap stops a black page pushing the header up into a light grey band.
 */
const HEADER_SHARE = 0.3
const HEADER_MAX_EXTRA = 0.04

/** Panels and chrome stay quieter than the text ramp: a card is a surface, not a statement. */
const SURFACE_CHROMA = {
  panel: 0.0247,
  header: 0.0199,
  lightPanel: 0.006,
} as const

/**
 * The lightnesses a dark canvas cannot sit on without swallowing cards.
 *
 * Some two hundred components still write `gray.800` or `gray.900` directly instead of `bg.panel`.
 * They follow the ramp, which is why the greys were re-pointed at all — but a canvas that lands on
 * one of those steps leaves them drawn and invisible. Worth saying; not worth refusing, because
 * the fix belongs in those components.
 *
 * `gray.700` is deliberately not in the list although it is hard-coded too. It is the dark page
 * itself, so a component painting `gray.700` has been invisible on the default page since long
 * before a network could choose one, and warning about it would be the screen arguing with the
 * product rather than with a decision somebody just made.
 */
const HARD_CODED_PANEL_LIGHTNESSES = [
  NEUTRAL_PROFILE[800].lightness,
  NEUTRAL_PROFILE[900].lightness,
]
const LOW_SEPARATION_RANGE = 0.035

/** Above this there is nothing lighter left, so cards separate by their border or not at all. */
const BORDER_ONLY_LIGHTNESS = 0.995

/**
 * The eleven neutral shades for a canvas, as `#rrggbb`.
 *
 * Null for anything this cannot read, which every caller treats as "no branding": the tokens fall
 * back to the shipped greys on their own, so a malformed colour renders Communo rather than a
 * broken page.
 */
export const deriveNeutralRamp = (
  canvas: string | null | undefined
): Record<NeutralStep, string> | null => {
  const source = read(canvas)
  if (source === null) return null

  return NEUTRAL_STEPS.reduce(
    (ramp, step) => {
      const profile = NEUTRAL_PROFILE[step]

      ramp[step] = toHex({
        lightness: profile.lightness,
        chroma: Math.min(source.chroma, profile.chromaCap),
        hue: source.hue,
      })

      return ramp
    },
    {} as Record<NeutralStep, string>
  )
}

export interface NeutralSurfaces {
  /** The page itself: the colour as it was chosen, never a derivation of it. */
  canvas: string
  /** Cards, dialogs, popovers — everything the design system draws on the page. */
  panel: string
  /** The fixed header, and the mobile bar that mirrors it. */
  header: string
}

/** The surfaces for one colour mode, or null for a canvas this cannot read. */
export const deriveNeutralSurfaces = (
  canvas: string | null | undefined,
  appearance: Appearance
): NeutralSurfaces | null => {
  const source = read(canvas)
  if (source === null) return null

  const page = toHex(source)

  if (appearance === 'light') {
    const panel = toHex({
      lightness: Math.min(1, source.lightness + LIGHT_PANEL_OFFSET),
      chroma: Math.min(source.chroma, SURFACE_CHROMA.lightPanel),
      hue: source.hue,
    })

    return {
      canvas: page,
      panel,
      // The header is a panel that happens to be at the top: same colour, and the border under it
      // is what separates the two. Giving it a colour of its own only produced a third near-white.
      header: panel,
    }
  }

  const panelLightness = darkPanelLightness(source.lightness)
  const panel = toHex({
    lightness: panelLightness,
    chroma: Math.min(source.chroma, SURFACE_CHROMA.panel),
    hue: source.hue,
  })

  const header = toHex({
    lightness: darkHeaderLightness(source.lightness, panelLightness),
    chroma: Math.min(source.chroma, SURFACE_CHROMA.header),
    hue: source.hue,
  })

  return {
    canvas: page,
    panel,
    header,
  }
}

export type CanvasVerdict =
  | 'ok'
  | 'too-dark'
  | 'too-light'
  | 'low-separation'
  | 'border-only'

/**
 * What the screen should say about a colour before it is saved.
 *
 * Two of the five are refusals the API repeats — a canvas belonging to the other colour mode. The
 * other two are notes: a page so light that cards separate by their border alone, and a dark page
 * sitting where the not-yet-migrated cards sit.
 */
export const assessCanvas = (
  canvas: string | null | undefined,
  appearance: Appearance
): { verdict: CanvasVerdict; lightness: number; luminance: number } | null => {
  const source = read(canvas)
  if (source === null) return null

  const lightness = source.lightness
  const luminance = relativeLuminance(canvas as string)
  const measured = { lightness, luminance }

  if (appearance === 'light') {
    if (luminance < CANVAS_BOUNDS.light.minLuminance) {
      return { verdict: 'too-dark', ...measured }
    }

    return {
      verdict: lightness > BORDER_ONLY_LIGHTNESS ? 'border-only' : 'ok',
      ...measured,
    }
  }

  if (luminance > CANVAS_BOUNDS.dark.maxLuminance) {
    return { verdict: 'too-light', ...measured }
  }

  return {
    verdict: HARD_CODED_PANEL_LIGHTNESSES.some(
      (step) => Math.abs(lightness - step) < LOW_SEPARATION_RANGE
    )
      ? 'low-separation'
      : 'ok',
    ...measured,
  }
}

/**
 * WCAG 2.2 relative luminance (§1.4.3), the quantity every contrast ratio is built from.
 *
 * Spelled out here rather than taken from culori so that this file and `SurfaceLuminance` on the
 * server compute the same number from the same formula — the whole point of moving the gate onto
 * this quantity was that the two sides stopped disagreeing.
 */
export const relativeLuminance = (hex: string): number => {
  const channel = (at: number): number => {
    const value = parseInt(hex.trim().slice(at, at + 2), 16) / 255

    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }

  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}

/**
 * One colour mode's variables, as a style object.
 *
 * The form the preview panel needs: written inline on the element wrapping a face, they beat the
 * page's own rules, so an administrator configuring a network from the shared platform still sees
 * their colours in the preview without the platform repainting itself around them.
 */
export const neutralRampVariables = (
  canvas: string | null | undefined,
  appearance: Appearance
): Record<string, string> | null => {
  const ramp = deriveNeutralRamp(canvas)
  const surfaces = deriveNeutralSurfaces(canvas, appearance)
  if (ramp === null || surfaces === null) return null

  const variables: Record<string, string> = {}

  for (const step of NEUTRAL_STEPS) {
    variables[`--communo-neutral-${step}`] = ramp[step]
  }

  variables['--communo-canvas'] = surfaces.canvas
  variables['--communo-panel'] = surfaces.panel
  variables['--communo-header'] = surfaces.header

  return variables
}

/**
 * Both modes as CSS, ready to inline in the document head.
 *
 * The selectors are Chakra's own conditions, copied rather than imported because they are a
 * contract with the stylesheet and not a value: `_light` is `:root &, .light &` and `_dark` is
 * `.dark &, .dark .chakra-theme:not(.light) &`. Matching them is what makes `<Theme
 * appearance="dark">` — a dark subtree inside a light page, which is exactly what the branding
 * preview renders — read the dark surfaces.
 *
 * With one exception, and it is the difference between copying a contract and understanding it:
 * the light block excludes the dark document. Chakra can write plain `:root` because it always
 * emits both halves, so its `.dark` rule overrides at equal specificity. This emits one half when
 * a network filled one field — and `:root` matches `<html class="dark">`, which next-themes sets
 * as a class. A network that chose white for its light mode and left dark alone would have had
 * every member on dark mode reading near-white text on a white page.
 *
 * Returns an empty string when there is nothing to override, so a caller can drop it into a
 * `<style>` unconditionally and a network that chose nothing emits no rule at all.
 */
export const neutralRampCss = (
  light: string | null | undefined,
  dark: string | null | undefined
): string =>
  [
    block(':root:not(.dark),.light', light, 'light'),
    block('.dark,.dark .chakra-theme:not(.light)', dark, 'dark'),
  ].join('')

const block = (
  selector: string,
  canvas: string | null | undefined,
  appearance: Appearance
): string => {
  const variables = neutralRampVariables(canvas, appearance)
  if (variables === null) return ''

  const declarations = Object.entries(variables)
    .map(([name, value]) => `${name}:${value};`)
    .join('')

  return `${selector}{${declarations}}`
}

interface Oklch {
  lightness: number
  chroma: number
  hue: number
}

/** The canvas in OKLCH, or null for anything that is not a `#rrggbb` string. */
const read = (canvas: string | null | undefined): Oklch | null =>
  canvas === null || canvas === undefined ? null : hexToOklch(canvas.trim())

/**
 * Where a card sits on a dark page: on the anchor, unless the page is sitting on it too.
 *
 * Continuous by construction — at exactly {@link MIN_SURFACE_GAP} from the anchor both branches
 * give the same answer — so there is no lightness at which nudging the picker jumps the layout.
 */
const darkPanelLightness = (canvas: number): number => {
  const gap = DARK_PANEL_LIGHTNESS - canvas

  if (Math.abs(gap) >= MIN_SURFACE_GAP) {
    return DARK_PANEL_LIGHTNESS
  }

  return Math.min(
    1,
    Math.max(0, canvas + (gap >= 0 ? MIN_SURFACE_GAP : -MIN_SURFACE_GAP))
  )
}

/** The chrome, one step further from the page than the cards, in the same direction. */
const darkHeaderLightness = (canvas: number, panel: number): number => {
  const gap = panel - canvas
  const extra = Math.min(Math.abs(gap) * HEADER_SHARE, HEADER_MAX_EXTRA)

  return Math.min(1, Math.max(0, panel + Math.sign(gap) * extra))
}
