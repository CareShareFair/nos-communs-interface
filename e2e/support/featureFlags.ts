import type { Page, Route } from '@playwright/test'

/** PostHog endpoints answering the feature flags (`/flags` today, `/decide` before). */
const isFlagsRequest = (url: URL): boolean =>
  /^\/(flags|decide)\/?$/.test(url.pathname)

type FlagsPayload = {
  featureFlags?: Record<string, boolean | string>
  flags?: Record<string, unknown>
  [key: string]: unknown
}

/**
 * Bound of the real PostHog answer: past it, the page would give up waiting for its flags
 * (`NEW_SEARCH_FLAG_TIMEOUT_MS`, 1.5 s) and show the current search instead of the new one.
 */
const FLAGS_FETCH_TIMEOUT_MS = 1_000

/**
 * Turns the given PostHog flags on for this page, whatever their rollout: the real answer is
 * fetched and patched, so the other flags keep their value; when PostHog cannot be reached, or
 * is slow, only these flags are answered.
 */
export async function enableFeatureFlags(
  page: Page,
  keys: string[]
): Promise<void> {
  await page.route(isFlagsRequest, async (route: Route) => {
    let payload: FlagsPayload = {}
    try {
      const response = await route.fetch({
        timeout: FLAGS_FETCH_TIMEOUT_MS,
      })
      payload = (await response.json()) as FlagsPayload
    } catch {
      payload = {}
    }

    const featureFlags = { ...(payload.featureFlags ?? {}) }
    const flags = { ...(payload.flags ?? {}) }
    for (const key of keys) {
      featureFlags[key] = true
      flags[key] = { key, enabled: true, variant: null }
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        errorsWhileComputingFlags: false,
        featureFlagPayloads: {},
        ...payload,
        featureFlags,
        flags,
      }),
    })
  })
}
