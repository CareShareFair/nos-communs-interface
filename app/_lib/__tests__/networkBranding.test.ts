import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const headersMock = vi.fn()

vi.mock('next/headers', () => ({
  headers: () => Promise.resolve({ get: headersMock }),
}))

vi.mock('@/config/env', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/config/env')>()

  return {
    ...actual,
    // The platform's own API, as a build-time constant would supply it.
    env: { ...actual.env, API_URL: 'https://api.communo.app' },
  }
})

const { currentNetworkBranding } = await import('../networkBranding')

const BRANDING = {
  networkSlug: 'ville-x',
  networkName: 'Ville X',
  logoUrl: 'https://api.communo.app/media/images/abc',
  primaryColor: '#1A66FF',
}

const respondWith = (branding: unknown) =>
  vi.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ data: { currentNetworkBranding: branding } }),
  })

describe('currentNetworkBranding', () => {
  beforeEach(() => {
    headersMock.mockReturnValue('ville-x.espaces.communo.app')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  /**
   * The whole point of resolving this on the server. `HostNetworkResolver` reads its scope
   * from the Host it is called on, so asking the platform's API from a tenant domain answers
   * for the shared platform — no branding, no error, nothing to say why. This is the
   * assertion that catches that.
   */
  it('asks the API twin of the host the request came in on', async () => {
    const fetchMock = respondWith(BRANDING)
    vi.stubGlobal('fetch', fetchMock)

    await currentNetworkBranding()

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.ville-x.espaces.communo.app/graphql',
      expect.anything()
    )
  })

  it('returns the branding the tenant API reports', async () => {
    vi.stubGlobal('fetch', respondWith(BRANDING))

    await expect(currentNetworkBranding()).resolves.toEqual(BRANDING)
  })

  it('reports no branding on the shared platform', async () => {
    vi.stubGlobal('fetch', respondWith(null))

    await expect(currentNetworkBranding()).resolves.toBeNull()
  })

  /**
   * A branding lookup that fails must degrade to Communo's own look, never to a half-painted
   * page or a 500: the API being slow or down is not a reason not to serve the application.
   */
  it('reports no branding when the API cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('ECONNREFUSED')))

    await expect(currentNetworkBranding()).resolves.toBeNull()
  })

  it('reports no branding when the request carries no host', async () => {
    headersMock.mockReturnValue(null)
    const fetchMock = respondWith(BRANDING)
    vi.stubGlobal('fetch', fetchMock)

    await expect(currentNetworkBranding()).resolves.toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
