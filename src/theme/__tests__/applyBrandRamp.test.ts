import { beforeEach, describe, expect, it } from 'vitest'

import { applyBrandRamp, paintsCurrentPage } from '../applyBrandRamp'
import { BRAND_STEPS } from '../brandRamp'

describe('applyBrandRamp', () => {
  beforeEach(() => {
    document.documentElement.removeAttribute('style')
  })

  it('paints every step the theme reads, so one call restyles the whole application', () => {
    applyBrandRamp('#F97316')

    for (const step of BRAND_STEPS) {
      expect(
        document.documentElement.style.getPropertyValue(
          `--communo-brand-${step}`
        )
      ).not.toBe('')
    }
  })

  it('removes the override rather than writing Communo yellow', () => {
    applyBrandRamp('#F97316')
    applyBrandRamp(null)

    // The tokens fall back to yellow on their own. Writing it here would look identical and be
    // wrong: a network that cleared its colour would then be pinned to a copy of the default
    // rather than following it.
    for (const step of BRAND_STEPS) {
      expect(
        document.documentElement.style.getPropertyValue(
          `--communo-brand-${step}`
        )
      ).toBe('')
    }
  })

  it('paints the chosen colour and its text colour together', () => {
    applyBrandRamp('#F97316')

    const style = document.documentElement.style

    // `solid` reads the first and `contrast` the second, so a surface and its label are only
    // ever correct together. Neither is a step of the ramp: every step is derived at a fixed
    // lightness, so none of them is the colour that was actually picked.
    expect(style.getPropertyValue('--communo-brand-base')).toBe('#F97316')
    expect(style.getPropertyValue('--communo-brand-on-solid')).not.toBe('')
  })

  it('clears the chosen colour and its text colour together', () => {
    applyBrandRamp('#F97316')
    applyBrandRamp(null)

    // Half-clearing is the one state worse than either: a button still wearing the old brand
    // colour with a label written for the new one.
    expect(
      document.documentElement.style.getPropertyValue('--communo-brand-base')
    ).toBe('')
    expect(
      document.documentElement.style.getPropertyValue(
        '--communo-brand-on-solid'
      )
    ).toBe('')
  })

  it('leaves the page alone when the colour cannot be parsed', () => {
    applyBrandRamp('pas une couleur')

    expect(document.documentElement.getAttribute('style')).toBeNull()
  })
})

/**
 * The guard that decides whether the picker repaints the page or only the preview.
 *
 * It was missing, and the shared platform paid for it: configuring a network from communo.app
 * repainted Communo's own interface in that customer's colour, and it stayed that way until a
 * full reload. The preview panel reads the same draft, so the answer was always visible in the
 * right place — the page just followed along uninvited.
 */
describe('paintsCurrentPage', () => {
  it('is true inside the space being configured', () => {
    expect(paintsCurrentPage({ networkSlug: 'vega' }, 'vega')).toBe(true)
  })

  it('is false on the shared platform, where there is no space at all', () => {
    expect(paintsCurrentPage(null, 'vega')).toBe(false)
    expect(paintsCurrentPage(undefined, 'vega')).toBe(false)
  })

  it('is false inside one space while configuring another', () => {
    // Not reachable today — a tenant host is scoped to its own network — but the guard should
    // say no on its own rather than lean on that being enforced elsewhere.
    expect(paintsCurrentPage({ networkSlug: 'le-cadran' }, 'vega')).toBe(false)
  })
})
