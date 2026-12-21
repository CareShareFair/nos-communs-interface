import { describe, expect, it } from 'vitest'

import { extractEmailDomain } from './ssoUtils'

describe('extractEmailDomain', () => {
  it('extracts the domain of a valid email', () => {
    expect(extractEmailDomain('a@b.com')).toBe('b.com')
  })

  it('lowercases the domain', () => {
    expect(extractEmailDomain('A@B.COM')).toBe('b.com')
  })

  it('returns null when there is no @', () => {
    expect(extractEmailDomain('foo')).toBeNull()
  })

  it('returns null for an empty string', () => {
    expect(extractEmailDomain('')).toBeNull()
  })

  it('returns null when the domain is empty', () => {
    expect(extractEmailDomain('a@')).toBeNull()
  })

  it('returns null when the domain has no TLD', () => {
    expect(extractEmailDomain('a@localhost')).toBeNull()
  })

  it('trims surrounding whitespace before extracting', () => {
    expect(extractEmailDomain('  a@b.com  ')).toBe('b.com')
  })
})
