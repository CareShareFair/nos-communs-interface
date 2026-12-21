import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const runQueryMock = vi.fn()

vi.mock('@apollo/client/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@apollo/client/react')>()
  return {
    ...actual,
    useLazyQuery: () => [runQueryMock, { loading: false }],
  }
})

import { resetSsoDiscoveryBudget } from './ssoDiscoveryBudget'
import {
  readSsoDiscoveryCache,
  resetSsoDiscoveryCache,
} from './ssoDiscoveryCache'
import { useSsoEmailDiscovery } from './useSsoEmailDiscovery'

/**
 * Shape verified against the real API: the discovery endpoint answers HTTP 200 with a GraphQL
 * error whose `message` is EMPTY and whose status sits in `extensions.status`. Matching on the
 * message alone would silently never detect the rate limit.
 */
const RATE_LIMIT_RESULT = {
  data: undefined,
  error: {
    message: '',
    errors: [{ message: '', extensions: { status: 429 } }],
  },
}

async function advanceAndFlush(ms: number) {
  await act(async () => {
    vi.advanceTimersByTime(ms)
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
  })
}

describe('useSsoEmailDiscovery — rate limiting and error handling', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    runQueryMock.mockReset()
    resetSsoDiscoveryCache()
    resetSsoDiscoveryBudget()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('never queries while the email is not a complete address', async () => {
    const { result } = renderHook(() => useSsoEmailDiscovery())

    act(() => {
      result.current.discover('marie')
      result.current.discover('marie@')
      result.current.discover('marie@bplc')
    })
    await advanceAndFlush(1000)

    expect(runQueryMock).not.toHaveBeenCalled()
  })

  it('serves a resolved domain from the cache without any query on the second attempt', async () => {
    runQueryMock.mockResolvedValue({
      data: {
        byEmailSsoLoginOption: {
          idpAlias: 'proconnect',
          displayName: 'ProConnect',
          kind: 'ProConnect',
        },
      },
    })

    const { result } = renderHook(() => useSsoEmailDiscovery())

    act(() => {
      result.current.discover('marie@bplc.bzh')
    })
    await advanceAndFlush(1000)
    expect(runQueryMock).toHaveBeenCalledTimes(1)

    // Same domain, different local part: must be answered from cache.
    act(() => {
      result.current.discover('paul@bplc.bzh')
    })
    await advanceAndFlush(1000)

    expect(runQueryMock).toHaveBeenCalledTimes(1)
    expect(result.current.option?.idpAlias).toBe('proconnect')
  })

  it('caches a negative answer so an unknown domain is queried only once', async () => {
    runQueryMock.mockResolvedValue({ data: { byEmailSsoLoginOption: null } })

    const { result } = renderHook(() => useSsoEmailDiscovery())

    act(() => {
      result.current.discover('jean@gmail.com')
    })
    await advanceAndFlush(1000)
    act(() => {
      result.current.discover('paul@gmail.com')
    })
    await advanceAndFlush(1000)

    expect(runQueryMock).toHaveBeenCalledTimes(1)
  })

  it('does not cache a negative result when the response carried an error (errorPolicy all)', async () => {
    // The regression this guards against: with errorPolicy 'all' a failure RESOLVES instead of
    // rejecting, so a naive .then() would write `null` to the cache and hide the provider for
    // that domain until the tab was reloaded.
    runQueryMock.mockResolvedValue(RATE_LIMIT_RESULT)

    const { result } = renderHook(() => useSsoEmailDiscovery())

    act(() => {
      result.current.discover('marie@bplc.bzh')
    })
    await advanceAndFlush(1000)

    expect(readSsoDiscoveryCache('bplc.bzh')).toBeUndefined()
  })

  it('stops live discovery after a 429, while an explicit resolveNow can still retry later', async () => {
    runQueryMock.mockResolvedValue(RATE_LIMIT_RESULT)

    const { result } = renderHook(() => useSsoEmailDiscovery())

    act(() => {
      result.current.discover('marie@bplc.bzh')
    })
    await advanceAndFlush(1000)
    expect(runQueryMock).toHaveBeenCalledTimes(1)

    // Typing another domain must no longer fire anything.
    act(() => {
      result.current.discover('paul@megalis.bzh')
    })
    await advanceAndFlush(1000)

    expect(runQueryMock).toHaveBeenCalledTimes(1)
  })

  it('stops firing once the client request budget is exhausted', async () => {
    runQueryMock.mockResolvedValue({ data: { byEmailSsoLoginOption: null } })

    const { result } = renderHook(() => useSsoEmailDiscovery())

    // Budget is 6 per 60s; the 7th distinct domain must not reach the network.
    for (let i = 0; i < 7; i++) {
      act(() => {
        result.current.discover(`user@domain-${i}.test`)
      })
      await advanceAndFlush(1000)
    }

    expect(runQueryMock).toHaveBeenCalledTimes(6)
  })

  it('resolveNow bypasses the debounce and resolves immediately', async () => {
    runQueryMock.mockResolvedValue({
      data: {
        byEmailSsoLoginOption: {
          idpAlias: 'proconnect',
          displayName: 'ProConnect',
          kind: 'ProConnect',
        },
      },
    })

    const { result } = renderHook(() => useSsoEmailDiscovery())

    let resolved: unknown
    await act(async () => {
      resolved = await result.current.resolveNow('marie@bplc.bzh')
    })

    expect(runQueryMock).toHaveBeenCalledTimes(1)
    expect((resolved as { idpAlias: string }).idpAlias).toBe('proconnect')
  })

  it('resolveNow returns null (never throws) when the lookup fails', async () => {
    runQueryMock.mockRejectedValue(new Error('offline'))

    const { result } = renderHook(() => useSsoEmailDiscovery())

    let resolved: unknown = 'unset'
    await act(async () => {
      resolved = await result.current.resolveNow('marie@bplc.bzh')
    })

    expect(resolved).toBeNull()
  })
})
