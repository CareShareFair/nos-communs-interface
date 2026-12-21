import { describe, expect, it } from 'vitest'

import {
  coerceEmailDomains,
  isValidOidcDiscoveryUrl,
  parseEmailDomains,
  validateEmailDomain,
} from './networkSsoFormUtils'

describe('isValidOidcDiscoveryUrl', () => {
  it('accepts an https discovery URL', () => {
    expect(
      isValidOidcDiscoveryUrl(
        'https://idp.example.com/.well-known/openid-configuration'
      )
    ).toBe(true)
  })

  it('accepts a bare https origin without the well-known suffix', () => {
    expect(isValidOidcDiscoveryUrl('https://idp.example.com')).toBe(true)
  })

  it('rejects a non-localhost http URL', () => {
    expect(isValidOidcDiscoveryUrl('http://x')).toBe(false)
  })

  it('tolerates http on localhost for local development', () => {
    expect(
      isValidOidcDiscoveryUrl(
        'http://localhost:8080/.well-known/openid-configuration'
      )
    ).toBe(true)
  })

  it('rejects non-http(s) protocols', () => {
    expect(isValidOidcDiscoveryUrl('ftp://idp.example.com')).toBe(false)
  })

  it('rejects an empty string', () => {
    expect(isValidOidcDiscoveryUrl('')).toBe(false)
  })

  it('rejects a malformed URL', () => {
    expect(isValidOidcDiscoveryUrl('not a url')).toBe(false)
  })
})

describe('parseEmailDomains', () => {
  it('splits on comma/space/newline, lowercases, trims and dedupes', () => {
    expect(parseEmailDomains('A.com, b.com\n b.com')).toEqual([
      'a.com',
      'b.com',
    ])
  })

  it('strips a leading @ from each entry', () => {
    expect(parseEmailDomains('@a.com @b.com')).toEqual(['a.com', 'b.com'])
  })

  it('drops empty entries', () => {
    expect(parseEmailDomains('a.com,,   ,b.com')).toEqual(['a.com', 'b.com'])
  })

  it('returns an empty array for an empty string', () => {
    expect(parseEmailDomains('')).toEqual([])
  })
})

describe('validateEmailDomain', () => {
  it('accepts a simple domain', () => {
    expect(validateEmailDomain('a.com')).toBe(true)
  })

  it('accepts a subdomain', () => {
    expect(validateEmailDomain('sub.a.com')).toBe(true)
  })

  it('rejects an email address (contains @)', () => {
    expect(validateEmailDomain('a@b')).toBe(false)
  })

  it('rejects a value with no dot', () => {
    expect(validateEmailDomain('nodot')).toBe(false)
  })

  it('rejects an empty string', () => {
    expect(validateEmailDomain('')).toBe(false)
  })
})

describe('coerceEmailDomains', () => {
  it('maps an array of strings through unchanged', () => {
    expect(coerceEmailDomains(['a.com', 'b.com'])).toEqual(['a.com', 'b.com'])
  })

  it('stringifies non-string array items', () => {
    expect(coerceEmailDomains([1, 2])).toEqual(['1', '2'])
  })

  it('returns an empty array when given a non-array value', () => {
    expect(coerceEmailDomains(null)).toEqual([])
    expect(coerceEmailDomains(undefined)).toEqual([])
    expect(coerceEmailDomains('a.com')).toEqual([])
  })
})
