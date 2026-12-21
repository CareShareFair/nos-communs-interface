import { beforeEach, describe, expect, it, vi } from 'vitest'

const { googleAliasRef, microsoftAliasRef } = vi.hoisted(() => ({
  googleAliasRef: { current: null as string | null },
  microsoftAliasRef: { current: null as string | null },
}))

vi.mock('@/auth/ssoProviders', () => ({
  googleIdpAlias: () => googleAliasRef.current,
  microsoftIdpAlias: () => microsoftAliasRef.current,
}))

import { configuredSocialProviders } from './socialProvidersUtils'

beforeEach(() => {
  googleAliasRef.current = 'google'
  microsoftAliasRef.current = null
})

describe('configuredSocialProviders', () => {
  it('lists Google then Microsoft, in visual order', () => {
    expect(configuredSocialProviders().map((p) => p.id)).toEqual([
      'google',
      'microsoft',
    ])
  })

  it('excludes FranceConnect, which must use the full DSFR button instead of a pill', () => {
    // Shrinking or re-cropping the FranceConnect logo would breach the DSFR charter, so it can
    // never appear in this grid — see FranceConnectButton.
    expect(configuredSocialProviders().map((p) => p.id)).not.toContain(
      'franceConnect'
    )
  })

  it('wires Google from the environment alias', () => {
    googleAliasRef.current = 'google'

    expect(configuredSocialProviders()[0].alias).toBe('google')
  })

  it('leaves Google unwired when no alias is configured, so its pill reads "coming soon"', () => {
    googleAliasRef.current = null

    expect(configuredSocialProviders()[0].alias).toBeNull()
  })

  it('keeps Microsoft unwired while no env alias is configured', () => {
    expect(configuredSocialProviders()[1].alias).toBeNull()
  })

  it('wires Microsoft from the environment alias once the broker exists', () => {
    microsoftAliasRef.current = 'microsoft'

    expect(configuredSocialProviders()[1].alias).toBe('microsoft')
  })
})
