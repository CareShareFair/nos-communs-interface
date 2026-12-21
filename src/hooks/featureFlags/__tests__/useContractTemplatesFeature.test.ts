import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import {
  CONTRACT_TEMPLATES_FEATURE_FLAG,
  useContractTemplatesFeature,
} from '../useContractTemplatesFeature'

let flag: boolean | undefined
vi.mock('posthog-js/react', () => ({
  useFeatureFlagEnabled: () => flag,
}))

describe('useContractTemplatesFeature', () => {
  it('names the flag PostHog targets', () => {
    expect(CONTRACT_TEMPLATES_FEATURE_FLAG).toBe('contract-templates')
  })

  it('hides the screens while the flag is unknown or off', () => {
    flag = undefined
    expect(renderHook(() => useContractTemplatesFeature()).result.current).toBe(
      false
    )
    flag = false
    expect(renderHook(() => useContractTemplatesFeature()).result.current).toBe(
      false
    )
  })

  it('shows them once the flag is on', () => {
    flag = true
    expect(renderHook(() => useContractTemplatesFeature()).result.current).toBe(
      true
    )
  })
})
