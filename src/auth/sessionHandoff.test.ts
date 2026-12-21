import { describe, expect, it, vi } from 'vitest'

import type { KeycloakTokenResponse } from './keycloakLegacyBridgeLogin'
import { refreshHandedOverSession } from './sessionHandoff'

const tokens = (accessToken: string): KeycloakTokenResponse => ({
  access_token: accessToken,
  refresh_token: `${accessToken}-refresh`,
})

describe('refreshHandedOverSession', () => {
  it('refreshes a session of the public client from the browser', async () => {
    const exchangeBackend = vi.fn()

    const result = await refreshHandedOverSession('rt', {
      publicClient: () => Promise.resolve(tokens('public')),
      exchangeBackend,
    })

    expect(result?.access_token).toBe('public')
    expect(exchangeBackend).not.toHaveBeenCalled()
  })

  it('refreshes an impersonation session, as Ronde hands over, through the API', async () => {
    const exchangeBackend = vi.fn(() => Promise.resolve(tokens('exchange')))

    const result = await refreshHandedOverSession('rt', {
      publicClient: () => Promise.resolve(null),
      exchangeBackend,
    })

    expect(exchangeBackend).toHaveBeenCalledWith('rt')
    expect(result?.access_token).toBe('exchange')
  })

  it('gives up without throwing when neither can refresh', async () => {
    const result = await refreshHandedOverSession('rt', {
      publicClient: () => Promise.reject(new Error('network')),
      exchangeBackend: () => Promise.reject(new Error('denied')),
    })

    expect(result).toBeNull()
  })
})
