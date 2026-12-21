// Sentry client init (Next.js convention file, runs at browser startup).
// Migrated from @sentry/react to @sentry/nextjs (It. 10): adds router-aware
// navigation spans via onRouterTransitionStart + server/edge via instrumentation.ts.
//
// Nos Communs (étude parcours, lot C2) : `@sentry/nextjs` et son enregistrement de session
// pesaient ~88 Ko compressés sur chaque page, même sans DSN (Sentry n'envoie alors rien).
// Ils ne sont plus chargés que si la construction a un DSN : `NEXT_PUBLIC_SENTRY_DSN` est
// écrit en dur dans le code à la construction, donc sans DSN l'import ci-dessous disparaît.
import type * as SentryModule from '@sentry/nextjs'

import { env, isProd, mode } from '@/config/env'
import { scrubSentryEvent } from '@/services/tracking/privacy'

let sentry: typeof SentryModule | null = null

function demarrerSentry(Sentry: typeof SentryModule): void {
  sentry = Sentry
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
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1,
    // Spelled out although they are the defaults: replays never show text, typed values or
    // images, which is what the privacy policy promises.
    integrations: [
      Sentry.replayIntegration({
        maskAllText: true,
        maskAllInputs: true,
        blockAllMedia: true,
      }),
    ],
  })
}

if (isProd && process.env.NEXT_PUBLIC_SENTRY_DSN) {
  void import('@sentry/nextjs').then(demarrerSentry)
}

// Instruments App Router client-side navigations (replaces the react-router-v7
// browser tracing integration removed with the data router). Nos Communs : rien tant que
// Sentry n'est pas chargé.
export const onRouterTransitionStart: typeof SentryModule.captureRouterTransitionStart =
  (...args) => sentry?.captureRouterTransitionStart(...args)
