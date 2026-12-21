import { describe, expect, it } from 'vitest'

import { apiUrlForHost, isTenantHostFor, reachableSpaceUrl } from './env'

const PLATFORM_API = 'https://api.demo.communo.app'

/**
 * On a tenant domain, calling the platform's API would silently serve the shared platform:
 * the backend reads its scope from the request's Host, so every list would come back empty of
 * the tenant's own data with nothing to say why. This derivation is what makes the browser
 * talk to the API twin of wherever it actually stands.
 */
describe('apiUrlForHost', () => {
  it('keeps the configured URL on the platform itself', () => {
    expect(apiUrlForHost(PLATFORM_API, 'demo.communo.app')).toBe(PLATFORM_API)
  })

  it('derives the api. twin on a tenant subdomain', () => {
    expect(apiUrlForHost(PLATFORM_API, 'vega.demo.communo.app')).toBe(
      'https://api.vega.demo.communo.app'
    )
  })

  it('derives the api. twin on a customer domain', () => {
    expect(apiUrlForHost(PLATFORM_API, 'vega.bernard.host')).toBe(
      'https://api.vega.bernard.host'
    )
  })

  it('keeps the configured URL during local development', () => {
    // pnpm dev against a remote API is a normal workflow; deriving api.localhost:3000
    // would break it on the first request.
    expect(apiUrlForHost(PLATFORM_API, 'localhost:3000')).toBe(PLATFORM_API)
    expect(apiUrlForHost(PLATFORM_API, '127.0.0.1:3000')).toBe(PLATFORM_API)
  })

  it('keeps the configured URL outside a browser', () => {
    expect(apiUrlForHost(PLATFORM_API, null)).toBe(PLATFORM_API)
  })

  /**
   * A dedicated space on a developer's machine.
   *
   * The API reads its scope from its own Host, so a browser standing on `vega.local:3000` and
   * calling `localhost:4242` is asking the shared platform — the page loads, wearing Communo's
   * identity, with none of the network's data and nothing to say why. Deriving the twin is what
   * makes the space actually be the space.
   *
   * The port is kept, unlike the deployed case: a tenant is only ever reached through the proxy
   * on 443, and locally the API is wherever the developer's stack put it.
   */
  it('derives a local api. twin, keeping the API port', () => {
    expect(apiUrlForHost('http://localhost:4242', 'vega.local:3000')).toBe(
      'http://api.vega.local:4242'
    )
  })

  it('derives a local twin even from a configured URL that follows the convention', () => {
    expect(apiUrlForHost(PLATFORM_API, 'vega.local:3000')).toBe(
      'https://api.vega.local'
    )
  })

  /** `.localhost` is not `.local`, and neither is a name that merely contains it. */
  it('leaves lookalike local names alone', () => {
    expect(apiUrlForHost('http://localhost:4242', 'vega.localhost:3000')).toBe(
      'http://localhost:4242'
    )
    expect(
      apiUrlForHost('http://localhost:4242', 'vega.local.example.com')
    ).toBe('http://localhost:4242')
  })

  it('does not guess when the configured API does not follow the api. convention', () => {
    // A deployment whose API lives elsewhere has no derivable twin; guessing one would
    // point every tenant at a hostname nobody serves.
    expect(
      apiUrlForHost('https://backend.example.org', 'vega.demo.communo.app')
    ).toBe('https://backend.example.org')
  })

  it('says yes on a space opened locally, whose API is on localhost', () => {
    expect(isTenantHostFor('http://localhost:4242', 'vega.local:3000')).toBe(
      true
    )
    expect(isTenantHostFor(PLATFORM_API, 'vega.local')).toBe(true)
    // Not a `.local` name, just one that contains the label.
    expect(
      isTenantHostFor('http://localhost:4242', 'vega.localhost:3000')
    ).toBe(false)
  })

  it('normalises case, since Host headers arrive in any', () => {
    expect(apiUrlForHost(PLATFORM_API, 'VEGA.demo.communo.app')).toBe(
      'https://api.vega.demo.communo.app'
    )
  })
})

/**
 * The same host question, asked by anything that would otherwise send a visitor somewhere the
 * platform owns. Getting it wrong is not cosmetic: an unauthenticated visitor arriving on
 * their network's address would be bounced to Communo's marketing site, out of the space they
 * asked for, with nothing on the page to say where they went.
 */
describe('isTenantHostFor', () => {
  it('says no on the platform itself', () => {
    expect(isTenantHostFor(PLATFORM_API, 'demo.communo.app')).toBe(false)
  })

  it('says yes on a dedicated space, subdomain or customer domain alike', () => {
    expect(isTenantHostFor(PLATFORM_API, 'le-cadran.demo.communo.app')).toBe(
      true
    )
    expect(isTenantHostFor(PLATFORM_API, 'vega.bernard.host')).toBe(true)
  })

  it('says no during local development', () => {
    expect(isTenantHostFor(PLATFORM_API, 'localhost:3000')).toBe(false)
    expect(isTenantHostFor(PLATFORM_API, '127.0.0.1:3000')).toBe(false)
  })

  it('says no outside a browser, and when there is nothing to derive from', () => {
    expect(isTenantHostFor(PLATFORM_API, null)).toBe(false)
    expect(isTenantHostFor(undefined, 'le-cadran.demo.communo.app')).toBe(false)
    // A deployment whose API does not follow the api. convention: every host then reads as
    // the platform, which keeps the existing behaviour rather than inventing a tenant.
    expect(
      isTenantHostFor('https://backend.example.org', 'anything.example.com')
    ).toBe(false)
  })

  it('says yes on a space opened locally, whose API is on localhost', () => {
    expect(isTenantHostFor('http://localhost:4242', 'vega.local:3000')).toBe(
      true
    )
    expect(isTenantHostFor(PLATFORM_API, 'vega.local')).toBe(true)
    // Not a `.local` name, just one that contains the label.
    expect(
      isTenantHostFor('http://localhost:4242', 'vega.localhost:3000')
    ).toBe(false)
  })

  it('normalises case, since Host headers arrive in any', () => {
    expect(isTenantHostFor(PLATFORM_API, 'LE-CADRAN.demo.communo.app')).toBe(
      true
    )
    expect(isTenantHostFor(PLATFORM_API, 'DEMO.communo.app')).toBe(false)
  })
})

/**
 * The API answers with a scheme and a host, which is all a deployed space needs. A space opened on
 * a developer's machine is served on whatever port the front runs on, and the API cannot know it —
 * so the link it hands over lands where nothing is listening.
 */
describe('reachableSpaceUrl', () => {
  it('adds the window port to a portless local space', () => {
    expect(reachableSpaceUrl('http://vega.local', 'vega.local:3000')).toBe(
      'http://vega.local:3000'
    )
  })

  it('leaves a deployed space alone', () => {
    expect(
      reachableSpaceUrl('https://vega.bernard.host', 'demo.communo.app')
    ).toBe('https://vega.bernard.host')
  })

  it('leaves a local space that already names its port alone', () => {
    expect(reachableSpaceUrl('http://vega.local:8080', 'vega.local:3000')).toBe(
      'http://vega.local:8080'
    )
  })

  it('leaves it alone when the window has no port of its own', () => {
    expect(reachableSpaceUrl('http://vega.local', 'communo.app')).toBe(
      'http://vega.local'
    )
  })

  it('leaves it alone outside a browser, and for anything it cannot read', () => {
    expect(reachableSpaceUrl('http://vega.local', null)).toBe(
      'http://vega.local'
    )
    expect(reachableSpaceUrl('not a url', 'vega.local:3000')).toBe('not a url')
  })
})
