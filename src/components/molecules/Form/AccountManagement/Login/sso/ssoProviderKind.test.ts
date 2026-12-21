import { describe, expect, it } from 'vitest'

import {
  dedicatedLoginUrl,
  gateSsoLoginOption,
  resolveSsoProviderKind,
} from './ssoProviderKind'

describe('resolveSsoProviderKind', () => {
  it('maps kind=ProConnect to the ProConnect provider', () => {
    expect(
      resolveSsoProviderKind({ idpAlias: 'proconnect', kind: 'ProConnect' })
    ).toBe('ProConnect')
  })

  it('maps kind=CustomOidc to the network provider', () => {
    expect(
      resolveSsoProviderKind({ idpAlias: 'network-abc', kind: 'CustomOidc' })
    ).toBe('CustomOidc')
  })

  it('falls back to ProConnect for the global "proconnect" alias when kind is absent', () => {
    // Keeps the screen correct against an API deployed before `kind` existed.
    expect(resolveSsoProviderKind({ idpAlias: 'proconnect' })).toBe(
      'ProConnect'
    )
    expect(resolveSsoProviderKind({ idpAlias: 'proconnect', kind: null })).toBe(
      'ProConnect'
    )
  })

  it('defaults to the network provider for an unknown or empty kind', () => {
    // An unrecognized value must never render the State-branded button.
    expect(
      resolveSsoProviderKind({ idpAlias: 'network-abc', kind: 'Something' })
    ).toBe('CustomOidc')
    expect(resolveSsoProviderKind({ idpAlias: 'network-abc' })).toBe(
      'CustomOidc'
    )
  })

  it('does not treat a lookalike alias as ProConnect', () => {
    expect(resolveSsoProviderKind({ idpAlias: 'proconnect-fake' })).toBe(
      'CustomOidc'
    )
  })
})

describe('gateSsoLoginOption', () => {
  const PROCONNECT = {
    idpAlias: 'proconnect',
    displayName: 'ProConnect',
    kind: 'ProConnect' as const,
  }
  const CUSTOM = {
    idpAlias: 'network-abc',
    displayName: 'ACME',
    kind: 'CustomOidc' as const,
  }

  it('hides a ProConnect option while the feature flag is off', () => {
    expect(gateSsoLoginOption(PROCONNECT, false)).toBeNull()
  })

  it('shows a ProConnect option once the feature flag is on', () => {
    expect(gateSsoLoginOption(PROCONNECT, true)).toBe(PROCONNECT)
  })

  it('never hides a network custom connector, which is a shipped feature', () => {
    expect(gateSsoLoginOption(CUSTOM, false)).toBe(CUSTOM)
    expect(gateSsoLoginOption(CUSTOM, true)).toBe(CUSTOM)
  })

  it('hides an option whose kind is missing but whose alias is the global ProConnect one', () => {
    // Defence in depth: the alias fallback must be gated too, not just an explicit kind.
    expect(
      gateSsoLoginOption({ idpAlias: 'proconnect', displayName: 'X' }, false)
    ).toBeNull()
  })

  it('passes null through', () => {
    expect(gateSsoLoginOption(null, false)).toBeNull()
    expect(gateSsoLoginOption(null, true)).toBeNull()
  })
})

describe('dedicatedLoginUrl', () => {
  it('points at the dedicated login page when the network has a domain', () => {
    expect(
      dedicatedLoginUrl({
        dedicatedDomainUrl: 'https://territoire.communo.app',
      })
    ).toBe('https://territoire.communo.app/login')
  })

  it('returns undefined for an ordinary network, which is the common case', () => {
    expect(dedicatedLoginUrl({ dedicatedDomainUrl: null })).toBeUndefined()
    expect(dedicatedLoginUrl({})).toBeUndefined()
    expect(dedicatedLoginUrl(null)).toBeUndefined()
    expect(dedicatedLoginUrl(undefined)).toBeUndefined()
  })

  it('refuses a hostile value rather than sending the browser to it', () => {
    // The value comes from the API, so this is defence in depth — but a login page is the
    // last place to discover that an open redirect was one field away.
    expect(
      dedicatedLoginUrl({ dedicatedDomainUrl: 'https://trusted.app@evil.com' })
    ).toBeUndefined()
    expect(
      dedicatedLoginUrl({ dedicatedDomainUrl: 'http://territoire.communo.app' })
    ).toBeUndefined()
  })
})
