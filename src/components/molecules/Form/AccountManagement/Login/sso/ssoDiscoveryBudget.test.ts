import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  canSpendSsoDiscoveryRequest,
  exhaustSsoDiscoveryBudgetFor,
  resetSsoDiscoveryBudget,
  spendSsoDiscoveryRequest,
} from './ssoDiscoveryBudget'

const MAX_REQUESTS_PER_WINDOW = 6

describe('ssoDiscoveryBudget', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    resetSsoDiscoveryBudget()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('allows up to the per-minute request budget', () => {
    for (let i = 0; i < MAX_REQUESTS_PER_WINDOW; i++) {
      expect(canSpendSsoDiscoveryRequest()).toBe(true)
      spendSsoDiscoveryRequest()
    }

    expect(canSpendSsoDiscoveryRequest()).toBe(false)
  })

  it('lets the window slide so the budget recovers after 60s', () => {
    for (let i = 0; i < MAX_REQUESTS_PER_WINDOW; i++) {
      spendSsoDiscoveryRequest()
    }
    expect(canSpendSsoDiscoveryRequest()).toBe(false)

    vi.advanceTimersByTime(60_001)

    expect(canSpendSsoDiscoveryRequest()).toBe(true)
  })

  it('exhaustFor blocks every request for the given cooldown, even an unspent budget', () => {
    // This is the 429 path: the server told us our own accounting is wrong (other tabs, other
    // colleagues behind the same IP), so back off entirely rather than keep guessing.
    exhaustSsoDiscoveryBudgetFor(30_000)

    expect(canSpendSsoDiscoveryRequest()).toBe(false)

    vi.advanceTimersByTime(30_001)

    expect(canSpendSsoDiscoveryRequest()).toBe(true)
  })

  it('stays well under the server limit of 10 per minute', () => {
    // A whole town hall shares one public IP; the client margin is deliberate.
    expect(MAX_REQUESTS_PER_WINDOW).toBeLessThan(10)
  })
})
