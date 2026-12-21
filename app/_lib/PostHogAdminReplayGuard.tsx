'use client'

import { usePathname } from 'next/navigation'
import { usePostHog } from 'posthog-js/react'
import { useLayoutEffect, useRef } from 'react'

import { isAdminPath } from '@/services/tracking/privacy'

/**
 * Keeps the admin area out of PostHog session replay: the recorder is stopped on the way into
 * `/admin` and started again on the way out.
 *
 * The replay masks typed values and nothing else. An admin screen is tables of names and e-mail
 * addresses, most of it in dialogs, drawers and menus rendered in a portal on `<body>`, where a
 * `ph-no-capture` class on the admin layout would not reach. Stopping the recorder leaves
 * nothing to forget.
 *
 * A layout effect, not an effect: it runs in the commit that inserts the admin screen, before
 * the recorder's `MutationObserver` is handed that insertion, so the first admin frame is not
 * recorded either. A page opened straight on `/admin` is covered by `disable_session_recording`
 * in `providers.tsx`: PostHog is initialised by its provider's effect, after this one has run.
 *
 * Renders nothing, and does nothing when PostHog is not configured.
 */
export const PostHogAdminReplayGuard = () => {
  const pathname = usePathname()
  const posthog = usePostHog()
  // True while this guard is what keeps the recorder off: leaving the admin only restarts a
  // recording the guard itself held back.
  const held = useRef(false)

  useLayoutEffect(() => {
    if (!posthog || !pathname) return

    if (isAdminPath(pathname)) {
      held.current = true
      if (posthog.__loaded) posthog.stopSessionRecording()
      return
    }

    if (held.current) {
      held.current = false
      // Lifts the client-side hold only: whether a replay is actually recorded is still decided
      // by the PostHog project settings (enabled, sampling, triggers) and by the opt-out.
      if (posthog.__loaded) posthog.startSessionRecording()
    }
  }, [pathname, posthog])

  return null
}
