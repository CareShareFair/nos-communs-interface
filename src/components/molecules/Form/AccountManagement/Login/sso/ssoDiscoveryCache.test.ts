import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  invalidateSsoDiscoveryCache,
  readSsoDiscoveryCache,
  resetSsoDiscoveryCache,
  writeSsoDiscoveryCache,
} from './ssoDiscoveryCache'

const OPTION = {
  idpAlias: 'proconnect',
  displayName: 'ProConnect',
  kind: 'ProConnect' as const,
  networkName: 'BPLC',
  networkSlug: 'bplc',
  networkLogoUrl: null,
}

describe('ssoDiscoveryCache', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    resetSsoDiscoveryCache()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns a cached option for a known domain', () => {
    writeSsoDiscoveryCache('bplc.bzh', OPTION)

    expect(readSsoDiscoveryCache('bplc.bzh')).toEqual({ option: OPTION })
  })

  it('caches negative results so an unknown domain is not re-queried', () => {
    // Most typed domains are personal addresses that will never be SSO-bound; not caching the
    // "no" would burn the request budget on them over and over.
    writeSsoDiscoveryCache('gmail.com', null)

    expect(readSsoDiscoveryCache('gmail.com')).toEqual({ option: null })
  })

  it('distinguishes a cached negative from a miss', () => {
    writeSsoDiscoveryCache('gmail.com', null)

    expect(readSsoDiscoveryCache('gmail.com')).not.toBeUndefined()
    expect(readSsoDiscoveryCache('never-seen.com')).toBeUndefined()
  })

  it('expires an entry past its storage TTL', () => {
    writeSsoDiscoveryCache('bplc.bzh', OPTION)

    vi.advanceTimersByTime(24 * 60 * 60 * 1000 + 1)

    expect(readSsoDiscoveryCache('bplc.bzh')).toBeUndefined()
  })

  it('survives a module-level read after the in-memory TTL by falling back to storage', () => {
    writeSsoDiscoveryCache('bplc.bzh', OPTION)

    // Past the 5min memory TTL but well within the 24h storage TTL.
    vi.advanceTimersByTime(10 * 60 * 1000)

    expect(readSsoDiscoveryCache('bplc.bzh')).toEqual({ option: OPTION })
  })

  it('forgets a domain on invalidate, so a failed lookup is never remembered as "no SSO"', () => {
    writeSsoDiscoveryCache('bplc.bzh', OPTION)

    invalidateSsoDiscoveryCache('bplc.bzh')

    expect(readSsoDiscoveryCache('bplc.bzh')).toBeUndefined()
  })

  it('stores only the domain, never the full email address', () => {
    writeSsoDiscoveryCache('bplc.bzh', OPTION)

    const keys = Object.keys(window.localStorage)
    expect(keys).toContain('communo:sso:d:bplc.bzh')
    expect(keys.join(' ')).not.toContain('@')
  })
})
