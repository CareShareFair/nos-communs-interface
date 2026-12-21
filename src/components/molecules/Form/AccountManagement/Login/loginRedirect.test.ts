import { loginRedirectFrom } from './loginRedirect'

describe('loginRedirectFrom', () => {
  it('returns undefined for null', () => {
    expect(loginRedirectFrom(null)).toBeUndefined()
  })

  it('returns undefined for an empty string', () => {
    expect(loginRedirectFrom('')).toBeUndefined()
  })

  it('returns an already-decoded path unchanged', () => {
    // nuqs/URLSearchParams hands us the value decoded once already.
    expect(loginRedirectFrom('/pooling')).toBe('/pooling')
  })

  it('does not double-decode a path carrying a literal percent-escape', () => {
    // `/pooling?q=50%25` decoded once by nuqs → this exact string; a second
    // decodeURIComponent would corrupt it to `/pooling?q=50%`.
    expect(loginRedirectFrom('/pooling?q=50%25')).toBe('/pooling?q=50%25')
  })

  it('does not throw on a malformed percent sequence (would crash the page)', () => {
    expect(() => loginRedirectFrom('%')).not.toThrow()
    expect(loginRedirectFrom('%')).toBe('%')
    expect(() => loginRedirectFrom('/x%E0%A4%A')).not.toThrow()
  })
})
