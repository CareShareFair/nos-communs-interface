import { neutralRampCss } from './neutralRamp'

/**
 * Repaints the page's own surfaces, now.
 *
 * The neutral ramp normally arrives in the document head, written by the server, which is what
 * makes the *first* paint already the network's. This is the other case: an administrator moving
 * the background picker, who expects the page under their hands to follow.
 *
 * ## Why a stylesheet and not inline variables
 *
 * {@link applyBrandRamp} writes its variables straight onto `documentElement.style`, which works
 * because one set of values serves both colour modes. These do not: there is a light canvas and a
 * dark one, and which applies is decided by a class on `<html>`. An inline style has no selector,
 * so it would paint the light surfaces onto a dark page.
 *
 * So the values go into a `<style>` of this module's own, appended last in the head. Same
 * specificity as the server's tag, later in document order, so it wins — and removing it puts the
 * server's back in charge rather than leaving a stale override behind.
 */
const ELEMENT_ID = 'communo-neutral-ramp'

export const applyNeutralRamp = (
  light: string | null | undefined,
  dark: string | null | undefined
): void => {
  if (typeof document === 'undefined') {
    return
  }

  const css = neutralRampCss(light, dark)
  const existing = document.getElementById(ELEMENT_ID)

  // Cleared rather than emptied: a network that goes back to the platform's colours should see the
  // token fallbacks, not a copy of them frozen at the moment it changed its mind.
  if (css === '') {
    existing?.remove()

    return
  }

  if (existing !== null) {
    existing.textContent = css

    return
  }

  const style = document.createElement('style')
  style.id = ELEMENT_ID
  style.textContent = css
  document.head.append(style)
}
