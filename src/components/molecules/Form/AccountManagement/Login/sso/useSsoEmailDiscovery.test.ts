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
import { resetSsoDiscoveryCache } from './ssoDiscoveryCache'
import { useSsoEmailDiscovery } from './useSsoEmailDiscovery'

const EMAIL = 'user@example.com'
const RESOLVED_OPTION = {
  idpAlias: 'network-idp',
  displayName: 'Acme SSO',
}

// Advances the fake debounce timer and flushes the microtask queue so any
// already-attached promise .then()/.catch() handlers get a chance to run,
// without depending on vi.waitFor's real-time polling (which doesn't mix
// well with fake timers).
async function advanceAndFlush(ms: number) {
  await act(async () => {
    vi.advanceTimersByTime(ms)
    await Promise.resolve()
    await Promise.resolve()
  })
}

describe('useSsoEmailDiscovery', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    runQueryMock.mockReset()
    // The per-domain cache and the request budget both live at module scope (on purpose: they
    // are shared across remounts and across login screens), so they leak between test cases
    // unless reset here.
    resetSsoDiscoveryCache()
    resetSsoDiscoveryBudget()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('does not fire a query when disabled, even after the debounce delay', async () => {
    const { result } = renderHook(() =>
      useSsoEmailDiscovery({ enabled: false })
    )

    act(() => {
      result.current.discover(EMAIL)
    })
    await advanceAndFlush(1000)

    expect(runQueryMock).not.toHaveBeenCalled()
  })

  it('cancels a pending debounced query when enabled flips to false before it fires', async () => {
    runQueryMock.mockReturnValue(new Promise(() => {}))
    const { result, rerender } = renderHook(
      ({ enabled }) => useSsoEmailDiscovery({ enabled }),
      { initialProps: { enabled: true } }
    )

    act(() => {
      result.current.discover(EMAIL)
    })
    // Simulate the login form switching to the OTP phase before the 400ms
    // debounce elapses: this must cancel the pending timer.
    act(() => {
      rerender({ enabled: false })
    })
    await advanceAndFlush(1000)

    expect(runQueryMock).not.toHaveBeenCalled()
  })

  it('ignores an in-flight result once enabled turns false (stale result guard)', async () => {
    let resolveQuery: (value: {
      data: { byEmailSsoLoginOption: typeof RESOLVED_OPTION }
    }) => void = () => {}
    runQueryMock.mockReturnValue(
      new Promise((resolve) => {
        resolveQuery = resolve
      })
    )

    const { result, rerender } = renderHook(
      ({ enabled }) => useSsoEmailDiscovery({ enabled }),
      { initialProps: { enabled: true } }
    )

    act(() => {
      result.current.discover(EMAIL)
    })
    // Let the debounce timer fire and call runQuery, but the query itself
    // stays pending (deferred promise, not yet resolved).
    await advanceAndFlush(1000)
    expect(runQueryMock).toHaveBeenCalledTimes(1)

    // The form leaves the credentials phase (e.g. OTP submitted) while the
    // request is still in flight.
    act(() => {
      rerender({ enabled: false })
    })

    // The query resolves late, after the phase switch: the stale result
    // must be ignored (option stays null instead of being set).
    await act(async () => {
      resolveQuery({ data: { byEmailSsoLoginOption: RESOLVED_OPTION } })
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(result.current.option).toBeNull()
  })

  it('cancels a pending debounced query when the component unmounts before it fires', async () => {
    const { result, unmount } = renderHook(() =>
      useSsoEmailDiscovery({ enabled: true })
    )

    act(() => {
      result.current.discover(EMAIL)
    })
    // Real unmount (not an `enabled` flip): the pending debounce timer must
    // be cancelled instead of firing after the component is gone.
    unmount()
    await advanceAndFlush(1000)

    expect(runQueryMock).not.toHaveBeenCalled()
  })

  it('still resolves normally while enabled (credentials phase)', async () => {
    runQueryMock.mockResolvedValue({
      data: { byEmailSsoLoginOption: RESOLVED_OPTION },
    })

    const { result } = renderHook(() => useSsoEmailDiscovery({ enabled: true }))

    act(() => {
      result.current.discover(EMAIL)
    })
    await advanceAndFlush(1000)

    expect(result.current.option).toMatchObject(RESOLVED_OPTION)
  })
})
