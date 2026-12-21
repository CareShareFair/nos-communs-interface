// Sentry init for the Node.js server runtime (loaded by instrumentation.ts).
import * as Sentry from '@sentry/nextjs'

import { env, isProd, mode } from '@/config/env'
import { scrubSentryEvent } from '@/services/tracking/privacy'

Sentry.init({
  dsn: env.SENTRY_DSN,
  environment: mode,
  // Optional connector: off unless a DSN is configured (Communo reports errors to PostHog).
  enabled: isProd && Boolean(env.SENTRY_DSN),
  tracesSampleRate: 1,
  // No IP address, cookies or request headers that could identify someone; the only user
  // field is the account UUID (see src/services/tracking/privacy.ts).
  sendDefaultPii: false,
  beforeSend: (event) => scrubSentryEvent(event),
  beforeSendTransaction: (event) => scrubSentryEvent(event),
})
