import { posthog } from 'posthog-js'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { PostHogService } from './posthog'

vi.mock('posthog-js', () => ({
  posthog: {
    __loaded: true,
    identify: vi.fn(),
    reset: vi.fn(),
    get_distinct_id: vi.fn(() => 'anonymous-device-id'),
    setPersonProperties: vi.fn(),
    setPersonPropertiesForFlags: vi.fn(),
    featureFlags: { unsetPersonPropertiesForFlags: vi.fn() },
  },
}))

const asUser = (email: string | null) =>
  ({
    _Id: '0198a2b4-7c1e-7d3a-9f00-000000000001',
    id: '/users/camille-martin',
    email,
    fullname: 'Camille',
  }) as any

/**
 * Feature-flag overrides are sticky on the PostHog client, and `identify()` does not clear
 * them. That is how a support agent who signs in as themselves and then impersonates a
 * customer keeps evaluating flags as `@communo.app` — and shows internal-only UI inside the
 * customer's own space, which is exactly what a dedicated space is sold not to do.
 *
 * The bug leaves no trace: the flags are right for the admin, the screen is wrong for nobody
 * who can report it. Hence a test rather than a comment.
 */
describe('PostHogService.identify', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('asserts the identified user’s domain for flag evaluation', () => {
    PostHogService.identify(asUser('agent@ville-x.fr'))

    expect(posthog.setPersonPropertiesForFlags).toHaveBeenCalledWith(
      { email_domain: 'ville-x.fr' },
      true
    )
  })

  it('overrides a domain left behind by an earlier identity', () => {
    PostHogService.identify(asUser('support@communo.app'))
    PostHogService.identify(asUser('agent@ville-x.fr'))

    const calls = vi.mocked(posthog.setPersonPropertiesForFlags).mock.calls
    expect(calls.at(-1)?.[0]).toEqual({ email_domain: 'ville-x.fr' })
  })

  it('clears the override rather than keeping the previous person’s', () => {
    PostHogService.identify(asUser(null))

    expect(
      posthog.featureFlags.unsetPersonPropertiesForFlags
    ).toHaveBeenCalledWith(['email_domain'], true)
    expect(posthog.setPersonPropertiesForFlags).not.toHaveBeenCalled()
  })

  it('reloads the flags, so the change takes effect on the current screen', () => {
    PostHogService.identify(asUser('agent@ville-x.fr'))

    expect(posthog.setPersonPropertiesForFlags).toHaveBeenCalledWith(
      expect.anything(),
      true
    )
  })
})

describe('PostHogService.identify — pseudonymous identity', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('identifies by the account UUID, never by the slug-bearing IRI', () => {
    PostHogService.identify(asUser('agent@ville-x.fr'))

    expect(posthog.identify).toHaveBeenCalledWith(
      '0198a2b4-7c1e-7d3a-9f00-000000000001',
      expect.anything()
    )
  })

  it('starts a fresh identity on a browser still carrying a legacy /users/<slug> id', () => {
    vi.mocked(posthog.get_distinct_id).mockReturnValueOnce(
      '/users/camille-martin'
    )

    PostHogService.identify(asUser('agent@ville-x.fr'))

    expect(posthog.reset).toHaveBeenCalledOnce()
    expect(vi.mocked(posthog.reset).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(posthog.identify).mock.invocationCallOrder[0]
    )
  })

  it('keeps the current identity otherwise', () => {
    PostHogService.identify(asUser('agent@ville-x.fr'))

    expect(posthog.reset).not.toHaveBeenCalled()
  })

  it('does nothing without a UUID', () => {
    PostHogService.identify({ ...asUser('agent@ville-x.fr'), _Id: '' })

    expect(posthog.identify).not.toHaveBeenCalled()
  })
})
