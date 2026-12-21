// Next.js server instrumentation: reports the errors Next.js catches on the server (Server
// Components, Route Handlers, Server Actions) to PostHog, and to Sentry where it is set up
// (its server/edge init is loaded per runtime, and stays off without a DSN).
import { createOnRequestError } from '@posthog/next'
import * as Sentry from '@sentry/nextjs'
import type { Instrumentation } from 'next'

import { isProd } from '@/config/env'
import { isPostHogEnabled, posthogHost, posthogKey } from '@/config/posthog'
import { scrubExceptionProperties } from '@/services/tracking/privacy'

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./sentry.server.config')
  }
  if (process.env.NEXT_RUNTIME === 'edge') {
    await import('./sentry.edge.config')
  }
}

/**
 * Same privacy rules as in the browser (see src/services/tracking/privacy.ts): the person is
 * the account UUID the browser identified, messages and URLs are masked, and GeoIP is off —
 * the address seen here is the server's, not the person's.
 */
const postHogOnRequestError = createOnRequestError({
  apiKey: posthogKey,
  host: posthogHost,
  disabled: !isProd || !isPostHogEnabled,
  serverOptions: {
    disableGeoip: true,
    before_send: (event) => ({
      ...event,
      properties: scrubExceptionProperties(event.properties ?? {}),
    }),
  },
  beforeCapture: ({ properties }) => scrubExceptionProperties(properties),
})

export const onRequestError: Instrumentation.onRequestError = async (
  ...args
) => {
  Sentry.captureRequestError(...args)
  await postHogOnRequestError(...args)
}
