import { env } from '@/config/env'

/**
 * PostHog client settings. Without both a key and a host, `PostHogProvider` is left out and
 * PostHog never initialises: feature flags then never load, so callers must not wait for them.
 */
export const posthogKey = env.PUBLIC_POSTHOG_KEY?.trim() ?? ''
export const posthogHost = env.PUBLIC_POSTHOG_HOST?.trim() ?? ''
export const isPostHogEnabled = Boolean(posthogKey && posthogHost)
