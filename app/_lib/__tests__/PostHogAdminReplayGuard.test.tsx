import { render } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  pathname: '/',
  posthog: {
    __loaded: true,
    stopSessionRecording: vi.fn(),
    startSessionRecording: vi.fn(),
  },
}))

vi.mock('next/navigation', () => ({
  usePathname: () => state.pathname,
}))

vi.mock('posthog-js/react', () => ({
  usePostHog: () => state.posthog,
}))

const { PostHogAdminReplayGuard } = await import('../PostHogAdminReplayGuard')

/** Renders the guard on a first page, and returns how to navigate from there. */
const open = (pathname: string) => {
  state.pathname = pathname
  const view = render(<PostHogAdminReplayGuard />)

  return (next: string) => {
    state.pathname = next
    view.rerender(<PostHogAdminReplayGuard />)
  }
}

describe('PostHogAdminReplayGuard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    state.posthog.__loaded = true
  })

  it('leaves the recorder alone outside the admin', () => {
    const navigate = open('/pooling')
    navigate('/my/materials')
    navigate('/administration')

    expect(state.posthog.stopSessionRecording).not.toHaveBeenCalled()
    expect(state.posthog.startSessionRecording).not.toHaveBeenCalled()
  })

  it('stops the recorder on the way into the admin and restarts it on the way out', () => {
    const navigate = open('/pooling')

    navigate('/admin/users')
    expect(state.posthog.stopSessionRecording).toHaveBeenCalledTimes(1)
    expect(state.posthog.startSessionRecording).not.toHaveBeenCalled()

    navigate('/admin/bookings')
    expect(state.posthog.startSessionRecording).not.toHaveBeenCalled()

    navigate('/pooling')
    expect(state.posthog.startSessionRecording).toHaveBeenCalledTimes(1)

    // Back in the app: nothing more to lift.
    navigate('/my/materials')
    expect(state.posthog.startSessionRecording).toHaveBeenCalledTimes(1)
  })

  /**
   * On a page opened straight on `/admin`, this effect runs before PostHog is initialised: the
   * recorder is held back by `disable_session_recording` (providers.tsx), which only this guard
   * can lift afterwards.
   */
  it('lifts the hold set at init when the page was opened on the admin', () => {
    state.posthog.__loaded = false
    const navigate = open('/admin/users')
    expect(state.posthog.stopSessionRecording).not.toHaveBeenCalled()

    state.posthog.__loaded = true
    navigate('/pooling')

    expect(state.posthog.startSessionRecording).toHaveBeenCalledTimes(1)
  })
})
