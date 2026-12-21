import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/config/env', () => ({ env: { API_URL: 'https://api.test' } }))

vi.mock('@/auth/contextRequestHeader', () => ({
  withContextRequestHeader: (headers: Record<string, string>) => headers,
}))

vi.mock('@/services/serviceReachabilityMonitor', () => ({
  isHttpStatusInfrastructureFailure: () => false,
  notifyServiceLikelyDown: vi.fn(),
}))

import { useMercureSubscribeToken } from '../useMercureSubscribeToken'

const NOW_S = 1_800_000_000

/** An unsigned JWT is enough: the hook only reads `exp` to know when to renew. */
const jwtExpiringIn = (seconds: number) => {
  const encode = (value: object) =>
    btoa(JSON.stringify(value))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')
  return `${encode({ alg: 'HS256' })}.${encode({ exp: NOW_S + seconds })}.sig`
}

const fetchMock = vi.fn()

const respondWith = (token: string) =>
  fetchMock.mockResolvedValueOnce(
    new Response(JSON.stringify({ token, topics: ['t'] }), { status: 200 })
  )

describe('useMercureSubscribeToken', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(NOW_S * 1000)
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('renews the subscriber token shortly before it expires', async () => {
    const first = jwtExpiringIn(3600)
    const second = jwtExpiringIn(7200)
    respondWith(first)
    respondWith(second)

    const { result } = renderHook(() => useMercureSubscribeToken('jwt'))
    await waitFor(() => expect(result.current.token).toBe(first))

    await vi.advanceTimersByTimeAsync(3500 * 1000)

    await waitFor(() => expect(result.current.token).toBe(second))
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('does not renew before the token gets close to its expiry', async () => {
    respondWith(jwtExpiringIn(3600))

    const { result } = renderHook(() => useMercureSubscribeToken('jwt'))
    await waitFor(() => expect(result.current.token).not.toBeNull())

    await vi.advanceTimersByTimeAsync(3000 * 1000)

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
