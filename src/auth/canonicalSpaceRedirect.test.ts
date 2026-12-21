import { describe, expect, it } from 'vitest'

import { canonicalRedirectTarget } from './canonicalSpaceRedirect'

const at = (href: string) => {
  const url = new URL(href)

  return {
    hostname: url.hostname,
    host: url.host,
    pathname: url.pathname,
    search: url.search,
    hash: url.hash,
  }
}

describe('canonicalRedirectTarget', () => {
  it('stays put on the shared platform, which has no space address', () => {
    expect(
      canonicalRedirectTarget(null, at('https://app.communo.app/pooling'))
    ).toBeNull()
  })

  it('stays put on the address the space answers on', () => {
    expect(
      canonicalRedirectTarget(
        'https://partage.ville-x.fr',
        at('https://Partage.Ville-X.fr/n/ville-x')
      )
    ).toBeNull()
  })

  it('carries the visitor from the subdomain to the space, page included', () => {
    expect(
      canonicalRedirectTarget(
        'https://partage.ville-x.fr',
        at(
          'https://ville-x.espaces.communo.app/n/ville-x/settings?tab=domains#dns'
        )
      )
    ).toBe('https://partage.ville-x.fr/n/ville-x/settings?tab=domains#dns')
  })

  it('keeps the port the front is served on for a space opened locally', () => {
    expect(
      canonicalRedirectTarget(
        'http://vega.local',
        at('http://vega.espaces.local:3000/n/vega/settings/white-label')
      )
    ).toBe('http://vega.local:3000/n/vega/settings/white-label')
  })

  it('stays put when the address cannot be read', () => {
    expect(
      canonicalRedirectTarget('not a url', at('https://vega.espaces.local/'))
    ).toBeNull()
  })
})
