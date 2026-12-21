import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import {
  SUBSCRIPTION_PORTAL_FEATURE_FLAG,
  useSubscriptionPortalFeature,
} from '../useSubscriptionPortalFeature'

let flag: boolean | undefined
vi.mock('posthog-js/react', () => ({
  useFeatureFlagEnabled: () => flag,
}))

describe('useSubscriptionPortalFeature', () => {
  it('names the flag PostHog targets', () => {
    expect(SUBSCRIPTION_PORTAL_FEATURE_FLAG).toBe('subscription-portal')
  })

  it('hides payments while the flag is unknown or off', () => {
    flag = undefined
    expect(
      renderHook(() => useSubscriptionPortalFeature()).result.current
    ).toBe(false)
    flag = false
    expect(
      renderHook(() => useSubscriptionPortalFeature()).result.current
    ).toBe(false)
  })

  it('shows them once the flag is on', () => {
    flag = true
    expect(
      renderHook(() => useSubscriptionPortalFeature()).result.current
    ).toBe(true)
  })
})
