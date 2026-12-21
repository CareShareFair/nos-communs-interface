import { beforeEach, describe, expect, it } from 'vitest'

import { readLastLoginMethod, writeLastLoginMethod } from './lastLoginMethod'

describe('lastLoginMethod', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('round-trips a password login', () => {
    writeLastLoginMethod({ type: 'password' })

    expect(readLastLoginMethod()).toEqual({ type: 'password' })
  })

  it('round-trips an SSO login with its IdP alias', () => {
    writeLastLoginMethod({ type: 'sso', idpAlias: 'proconnect' })

    expect(readLastLoginMethod()).toEqual({
      type: 'sso',
      idpAlias: 'proconnect',
    })
  })

  it('returns null on a browser that never signed in', () => {
    expect(readLastLoginMethod()).toBeNull()
  })

  it('treats a corrupted payload as a first visit instead of throwing', () => {
    window.localStorage.setItem('communo:login:lastMethod', '{not json')

    expect(readLastLoginMethod()).toBeNull()
  })

  it('rejects an SSO entry without an alias', () => {
    window.localStorage.setItem(
      'communo:login:lastMethod',
      JSON.stringify({ type: 'sso' })
    )

    expect(readLastLoginMethod()).toBeNull()
  })

  it('stores only the method, never an email or identifier', () => {
    writeLastLoginMethod({ type: 'sso', idpAlias: 'google' })

    const raw = window.localStorage.getItem('communo:login:lastMethod')!
    expect(raw).not.toContain('@')
    expect(Object.keys(JSON.parse(raw)).sort()).toEqual(['idpAlias', 'type'])
  })
})
