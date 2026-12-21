import { BRAND_STEPS, deriveBrandRamp, deriveOnBrand } from './brandRamp'

/**
 * Repaints the whole application in a colour, now.
 *
 * The ramp is normally written into the document head by the server, which is what makes the
 * *first* paint already the network's. That leaves the case this function exists for: an admin
 * moving the colour picker, who expects the page under their hands to follow.
 *
 * Nothing else has to know. Every `brand.*` token in the theme reads one of these custom
 * properties, so setting them on `:root` restyles buttons, tabs, switches and focus rings in the
 * same frame — no reload, no refetch, no component subscribing to a colour.
 *
 * Thirteen properties, not eleven: the ramp's steps are all fixed-lightness derivations, so none
 * of them is the colour that was actually picked. `base` is that colour, and `on-solid` is the
 * text colour derived for it. They travel together because they are only ever correct together —
 * a surface painted in one and a label written in the other.
 *
 * Passing null puts the variables back, which is not the same as setting Communo's yellow: the
 * tokens fall back to it on their own, and removing the override is what lets a network that
 * cleared its colour see the default rather than a copy of it.
 */
export const applyBrandRamp = (
  primaryColor: string | null | undefined,
  /** The label tone the network chose, if it chose one. Empty or absent derives the default. */
  primaryTextColor?: string | null
): void => {
  if (typeof document === 'undefined') {
    return
  }

  const root = document.documentElement
  const ramp = deriveBrandRamp(primaryColor)

  for (const step of BRAND_STEPS) {
    if (ramp === null) {
      root.style.removeProperty(`--communo-brand-${step}`)
    } else {
      root.style.setProperty(`--communo-brand-${step}`, ramp[step])
    }
  }

  // Cleared in the same pass they are written, and never half-written: a surface left on the old
  // brand colour with a label in the new one is the one state worse than either.
  const base = primaryColor?.trim()
  const chosen = primaryTextColor?.trim()
  const onSolid =
    chosen !== undefined && chosen !== '' ? chosen : deriveOnBrand(primaryColor)

  if (ramp === null || base === undefined || base === '' || onSolid === null) {
    root.style.removeProperty('--communo-brand-base')
    root.style.removeProperty('--communo-brand-on-solid')

    return
  }

  root.style.setProperty('--communo-brand-base', base)
  root.style.setProperty('--communo-brand-on-solid', onSolid)
}

/**
 * Whether the page under the admin's hands is the space they are configuring.
 *
 * {@link applyBrandRamp} repaints *this* document, so the only question worth asking before
 * calling it from a settings screen is whose document this is. `space` is the branding the
 * server resolved for the current host: null on the shared platform, and on a dedicated host it
 * names the one network that host serves.
 *
 * It reads as an obvious guard and was missing, which cost the shared platform its own colours:
 * an admin configuring a network from communo.app repainted Communo's buttons, tabs and focus
 * rings in that customer's hue, and they stayed that way until the next full load. The page being
 * configured was not the page being changed.
 */
export const paintsCurrentPage = (
  space: { networkSlug: string } | null | undefined,
  slug: string
): boolean => space != null && space.networkSlug === slug
