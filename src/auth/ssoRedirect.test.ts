import {
  isSsoRedirectState,
  sanitizeDedicatedDomainUrl,
  sanitizeReturnUrl,
} from './ssoRedirect'

describe('sanitizeReturnUrl', () => {
  it('keeps an internal relative path', () => {
    expect(sanitizeReturnUrl('/pooling')).toBe('/pooling')
  })

  it('rejects a protocol-relative path (//host)', () => {
    expect(sanitizeReturnUrl('//evil.com')).toBeUndefined()
  })

  it('rejects an absolute URL', () => {
    expect(sanitizeReturnUrl('https://evil.com')).toBeUndefined()
  })

  it('rejects a path missing the leading slash', () => {
    expect(sanitizeReturnUrl('pooling')).toBeUndefined()
  })

  it('rejects an empty string', () => {
    expect(sanitizeReturnUrl('')).toBeUndefined()
  })

  it('rejects null and undefined', () => {
    expect(sanitizeReturnUrl(null)).toBeUndefined()
    expect(sanitizeReturnUrl(undefined)).toBeUndefined()
  })

  // Browsers (and the WHATWG URL parser) normalize backslashes to forward
  // slashes before resolving a URL. A value like '/\evil.com' passes the
  // naive "starts with '/' and not '//'" check yet `new URL('/\\evil.com',
  // origin)` resolves to the cross-origin 'https://evil.com' — a real
  // open redirect. These cases must be rejected outright.
  it('rejects a single-slash-then-backslash path (backslash normalizes to protocol-relative)', () => {
    expect(sanitizeReturnUrl('/\\evil.com')).toBeUndefined()
  })

  it('rejects a slash-backslash-slash path', () => {
    expect(sanitizeReturnUrl('/\\/evil.com')).toBeUndefined()
  })

  it('rejects a double-backslash path', () => {
    expect(sanitizeReturnUrl('\\\\evil.com')).toBeUndefined()
  })

  it('still allows a normal internal path', () => {
    expect(sanitizeReturnUrl('/n/acme/settings')).toBe('/n/acme/settings')
  })
})

describe('isSsoRedirectState', () => {
  it('accepts a valid SSO redirect state', () => {
    expect(isSsoRedirectState({ flow: 'sso', idpHint: 'google' })).toBe(true)
    expect(
      isSsoRedirectState({
        flow: 'sso',
        idpHint: 'google',
        returnUrl: '/pooling',
      })
    ).toBe(true)
  })

  it('rejects an object with the wrong flow', () => {
    expect(isSsoRedirectState({ flow: 'x' })).toBe(false)
  })

  it('rejects an object missing idpHint', () => {
    expect(isSsoRedirectState({ flow: 'sso' })).toBe(false)
  })

  it('rejects null', () => {
    expect(isSsoRedirectState(null)).toBe(false)
  })

  it('rejects a string', () => {
    expect(isSsoRedirectState('sso')).toBe(false)
  })
})

describe('sanitizeDedicatedDomainUrl', () => {
  it('keeps a bare https host', () => {
    expect(sanitizeDedicatedDomainUrl('https://territoire.communo.app')).toBe(
      'https://territoire.communo.app'
    )
  })

  it('normalises a trailing slash away', () => {
    expect(sanitizeDedicatedDomainUrl('https://territoire.communo.app/')).toBe(
      'https://territoire.communo.app'
    )
  })

  it('rejects http', () => {
    // A dedicated space that answers over plain http is a certificate that is not ready.
    expect(
      sanitizeDedicatedDomainUrl('http://territoire.communo.app')
    ).toBeUndefined()
  })

  it('rejects anything carrying a path, query or fragment', () => {
    expect(
      sanitizeDedicatedDomainUrl('https://evil.com/redirect?to=x')
    ).toBeUndefined()
    expect(sanitizeDedicatedDomainUrl('https://evil.com#x')).toBeUndefined()
  })

  it('rejects embedded credentials', () => {
    // `https://trusted.app@evil.com` reads as trusted.app to a human and resolves to evil.com.
    expect(
      sanitizeDedicatedDomainUrl('https://trusted.app@evil.com')
    ).toBeUndefined()
  })

  it('rejects a port', () => {
    expect(
      sanitizeDedicatedDomainUrl('https://territoire.communo.app:8443')
    ).toBeUndefined()
  })

  it('rejects a single-label host', () => {
    expect(sanitizeDedicatedDomainUrl('https://localhost')).toBeUndefined()
  })

  it('rejects nonsense', () => {
    expect(sanitizeDedicatedDomainUrl('not a url')).toBeUndefined()
    expect(sanitizeDedicatedDomainUrl('')).toBeUndefined()
    expect(sanitizeDedicatedDomainUrl(null)).toBeUndefined()
    expect(sanitizeDedicatedDomainUrl(undefined)).toBeUndefined()
  })
})
