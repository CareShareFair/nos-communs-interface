import { describe, expect, it } from 'vitest'

import { mustAcceptTerms } from './termsAcceptance'

const pending = { fakeUser: false, termsAcceptanceRequired: true }
const base = {
  loading: false,
  user: pending,
  impersonating: false,
  pathname: '/pooling',
}

describe('mustAcceptTerms', () => {
  it('asks a signed-in user who has not accepted the current terms', () => {
    expect(mustAcceptTerms(base)).toBe(true)
  })

  it('asks during the sign-up wizard too, where SSO accounts land unasked', () => {
    expect(mustAcceptTerms({ ...base, pathname: '/register' })).toBe(true)
  })

  it('leaves alone a user who already accepted', () => {
    expect(
      mustAcceptTerms({
        ...base,
        user: { fakeUser: false, termsAcceptanceRequired: false },
      })
    ).toBe(false)
  })

  it('does not treat an API that predates the field as a pending acceptance', () => {
    expect(mustAcceptTerms({ ...base, user: { fakeUser: false } })).toBe(false)
  })

  it('waits for the session to resolve', () => {
    expect(mustAcceptTerms({ ...base, loading: true })).toBe(false)
  })

  it('asks nothing of a visitor', () => {
    expect(mustAcceptTerms({ ...base, user: null })).toBe(false)
  })

  it('never lets a staff member accept on behalf of the user they impersonate', () => {
    expect(mustAcceptTerms({ ...base, impersonating: true })).toBe(false)
  })

  it('never asks a placeholder account', () => {
    expect(
      mustAcceptTerms({
        ...base,
        user: { fakeUser: true, termsAcceptanceRequired: true },
      })
    ).toBe(false)
  })

  it.each(['/login', '/logout', '/auth/callback', '/forgot-password'])(
    'stays out of the way on %s',
    (pathname) => {
      expect(mustAcceptTerms({ ...base, pathname })).toBe(false)
    }
  )
})
