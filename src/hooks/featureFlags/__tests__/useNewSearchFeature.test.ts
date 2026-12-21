import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type * as NewSearchFeature from '../useNewSearchFeature'

let flag: boolean | undefined
let flagHandlers: Array<() => void>
const fakePostHog = {
  featureFlags: { hasLoadedFlags: false },
  onFeatureFlags: (handler: () => void) => {
    flagHandlers.push(handler)
    return () => {
      flagHandlers = flagHandlers.filter((h) => h !== handler)
    }
  },
}
vi.mock('posthog-js/react', () => ({
  useFeatureFlagEnabled: () => flag,
  usePostHog: () => fakePostHog,
}))

const posthogConfig = { isPostHogEnabled: true }
vi.mock('@/config/posthog', () => ({
  get isPostHogEnabled() {
    return posthogConfig.isPostHogEnabled
  },
}))

// The "already waited" memo lives at module level: each test starts from a fresh page load.
let feature: typeof NewSearchFeature
beforeEach(async () => {
  vi.useFakeTimers()
  vi.resetModules()
  flag = undefined
  flagHandlers = []
  fakePostHog.featureFlags.hasLoadedFlags = false
  posthogConfig.isPostHogEnabled = true
  feature = await import('../useNewSearchFeature')
})

afterEach(() => {
  vi.useRealTimers()
})

const timeOut = () =>
  act(() => {
    vi.advanceTimersByTime(feature.NEW_SEARCH_FLAG_TIMEOUT_MS)
  })

describe('useNewSearchFeatureState', () => {
  it('reports a loading flag as undefined', () => {
    const { result } = renderHook(() => feature.useNewSearchFeatureState())

    expect(result.current).toBeUndefined()
  })

  it('settles on false when the flag never loads', () => {
    const { result } = renderHook(() => feature.useNewSearchFeatureState())

    timeOut()

    expect(result.current).toBe(false)
  })

  it('follows the flag once it loads', () => {
    const { result, rerender } = renderHook(() =>
      feature.useNewSearchFeatureState()
    )

    flag = true
    rerender()

    expect(result.current).toBe(true)
  })

  it('still switches on when the flag loads after the timeout', () => {
    const { result, rerender } = renderHook(() =>
      feature.useNewSearchFeatureState()
    )
    timeOut()

    flag = true
    rerender()

    expect(result.current).toBe(true)
  })

  it('does not wait again on a later mount once it timed out', () => {
    const first = renderHook(() => feature.useNewSearchFeatureState())
    timeOut()
    first.unmount()

    const { result } = renderHook(() => feature.useNewSearchFeatureState())

    expect(result.current).toBe(false)
  })

  it('does not wait at all when PostHog is disabled', () => {
    posthogConfig.isPostHogEnabled = false

    const { result } = renderHook(() => feature.useNewSearchFeatureState())

    expect(result.current).toBe(false)
  })

  it('reads false at once when flags are loaded without this one', () => {
    fakePostHog.featureFlags.hasLoadedFlags = true

    const { result } = renderHook(() => feature.useNewSearchFeatureState())

    expect(result.current).toBe(false)
  })

  it('stops waiting as soon as PostHog reports its flags, even failed', () => {
    const { result } = renderHook(() => feature.useNewSearchFeatureState())
    expect(result.current).toBeUndefined()

    act(() => {
      flagHandlers.forEach((handler) => handler())
    })

    expect(result.current).toBe(false)
  })
})

describe('useNewSearchFeature', () => {
  it('defaults to false while the flag loads', () => {
    const { result } = renderHook(() => feature.useNewSearchFeature())

    expect(result.current).toBe(false)
  })
})
