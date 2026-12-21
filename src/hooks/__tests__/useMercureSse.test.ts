import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/config/env', () => ({
  env: { MERCURE_PUBLIC_URL: 'https://mercure.test/.well-known/mercure' },
}))

vi.mock('@/services/serviceReachabilityMonitor', () => ({
  isHttpStatusInfrastructureFailure: (status: number) => status >= 500,
  notifyMercureHubLikelyDown: vi.fn(),
}))

import { useMercureSse } from '../useMercureSse'

const fetchMock = vi.fn()

const renderSse = (mercureToken = 'token-1') =>
  renderHook(
    ({ token }) =>
      useMercureSse({
        topics: ['https://api.test/users/u1/notifications'],
        mercureToken: token,
        onData: () => {},
      }),
    { initialProps: { token: mercureToken } }
  )

describe('useMercureSse', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it.each([401, 403])(
    'stops reconnecting when the hub refuses the token (%s)',
    async (status) => {
      fetchMock.mockResolvedValue(new Response(null, { status }))

      renderSse()
      await vi.advanceTimersByTimeAsync(10 * 60 * 1000)

      // The same token can only be refused again: wait for a new one instead of polling the hub.
      expect(fetchMock).toHaveBeenCalledTimes(1)
    }
  )

  it('reconnects once a new token is handed over after a refusal', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }))

    const { rerender } = renderSse('expired')
    await vi.advanceTimersByTimeAsync(0)
    rerender({ token: 'fresh' })
    await vi.advanceTimersByTimeAsync(0)

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe(
      'Bearer fresh'
    )
  })

  it('keeps retrying with backoff when the hub is down', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 502 }))

    renderSse()
    // 1s + 2s + 4s of backoff: three retries after the first attempt.
    await vi.advanceTimersByTimeAsync(7000)

    expect(fetchMock).toHaveBeenCalledTimes(4)
  })
  it('delivers an event whose data line is split across two chunks', async () => {
    const encoder = new TextEncoder()
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode('data: {"id":'))
        controller.enqueue(encoder.encode('"n1"}\n\n'))
      },
    })
    fetchMock.mockResolvedValue(new Response(body, { status: 200 }))
    const onData = vi.fn()

    renderHook(() =>
      useMercureSse({
        topics: ['https://api.test/users/u1/notifications'],
        mercureToken: 'token-1',
        onData,
      })
    )
    await vi.advanceTimersByTimeAsync(0)

    expect(onData).toHaveBeenCalledWith('{"id":"n1"}')
  })
})
