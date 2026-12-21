import { describe, expect, it } from 'vitest'

import {
  buildWebLegalUrl,
  buildWebPricingUrl,
  DEFAULT_WEB_URL,
} from '../externalLinks'

describe('buildWebPricingUrl', () => {
  it('appends the pricing anchor to the marketing site origin', () => {
    expect(buildWebPricingUrl('https://communo.app')).toBe(
      'https://communo.app/#pricing'
    )
  })

  it('does not double the slash when the origin has a trailing one', () => {
    expect(buildWebPricingUrl('http://localhost:4000/')).toBe(
      'http://localhost:4000/#pricing'
    )
  })

  it('returns undefined when the marketing site URL is not configured', () => {
    expect(buildWebPricingUrl(undefined)).toBeUndefined()
    expect(buildWebPricingUrl('')).toBeUndefined()
  })
})

describe('buildWebLegalUrl', () => {
  it('points French readers at the un-prefixed page', () => {
    expect(buildWebLegalUrl('http://localhost:4000/', 'privacy', 'fr')).toBe(
      'http://localhost:4000/privacy'
    )
  })

  it('points English readers at the /en page', () => {
    expect(buildWebLegalUrl('https://web.test', 'terms', 'en-GB')).toBe(
      'https://web.test/en/terms'
    )
  })

  it('falls back to French for another or a missing language', () => {
    expect(buildWebLegalUrl('https://web.test', 'terms', 'de')).toBe(
      'https://web.test/terms'
    )
    expect(buildWebLegalUrl('https://web.test', 'terms')).toBe(
      'https://web.test/terms'
    )
  })

  it('falls back to the production site when the URL is not configured', () => {
    expect(buildWebLegalUrl(undefined, 'privacy', 'fr')).toBe(
      `${DEFAULT_WEB_URL}/privacy`
    )
  })
})
