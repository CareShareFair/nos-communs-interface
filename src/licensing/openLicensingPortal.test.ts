import { afterEach, describe, expect, it, vi } from 'vitest'

import i18n from '@/translations'

import { requestLicensingPortalHandoff } from './openLicensingPortal'

vi.mock('@/auth/ensureOidcUserFreshForApi', () => ({
  ensureOidcUserFreshForApi: vi.fn(),
}))

const session = () =>
  Promise.resolve({ accessToken: 'access', refreshToken: 'refresh' })

const respond = (status: number, body: unknown = {}) =>
  vi.fn(() =>
    Promise.resolve(
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      })
    )
  )

describe('requestLicensingPortalHandoff', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('posts the refresh token in the body and returns the portal URL', async () => {
    const fetch = respond(200, {
      url: 'https://portal.test/billing/pay?handoff=k',
    })
    vi.stubGlobal('fetch', fetch)

    const result = await requestLicensingPortalHandoff(
      '/networks/vega',
      session,
      'fr'
    )

    expect(result).toEqual({
      ok: true,
      url: 'https://portal.test/billing/pay?handoff=k',
    })
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toMatch(/\/licensing\/portal\/handoff$/)
    expect(JSON.parse(String(init.body))).toEqual({
      network: '/networks/vega',
      refreshToken: 'refresh',
      locale: 'fr',
    })
    expect((init.headers as Record<string, string>).Authorization).toBe(
      'Bearer access'
    )
  })

  it("sends the app's language as a short code, not the browser's", async () => {
    const fetch = respond(200, { url: 'https://portal.test/en/billing/pay' })
    vi.stubGlobal('fetch', fetch)
    await i18n.changeLanguage('en-GB')

    await requestLicensingPortalHandoff('/networks/vega', session)

    const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(JSON.parse(String(init.body)).locale).toBe('en')
  })

  it('reads a 404 as "no portal on this instance"', async () => {
    vi.stubGlobal('fetch', respond(404))

    expect(
      await requestLicensingPortalHandoff('/networks/vega', session)
    ).toEqual({ ok: false, reason: 'unavailable' })
  })

  it('reads a 403 as a refusal and a network failure as an error', async () => {
    vi.stubGlobal('fetch', respond(403))
    expect(
      await requestLicensingPortalHandoff('/networks/vega', session)
    ).toEqual({ ok: false, reason: 'forbidden' })

    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new Error('offline')))
    )
    expect(
      await requestLicensingPortalHandoff('/networks/vega', session)
    ).toEqual({ ok: false, reason: 'error' })
  })

  it('does not call the API without a session', async () => {
    const fetch = respond(200)
    vi.stubGlobal('fetch', fetch)

    expect(
      await requestLicensingPortalHandoff('/networks/vega', () =>
        Promise.resolve(null)
      )
    ).toEqual({ ok: false, reason: 'noSession' })
    expect(fetch).not.toHaveBeenCalled()
  })
})
