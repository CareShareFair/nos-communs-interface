import { useFeatureFlagEnabled } from 'posthog-js/react'

/**
 * PostHog flag gating paid licences in the app: the « Facturation » card of a network's
 * « Abonnement » page — payment summary pushed by the billing service and the « Gérer ma
 * licence » button that hands the manager over to the subscription portal.
 *
 * The back decides whether a portal exists at all (`portalAvailable`, from
 * `SUBSCRIPTION_PORTAL_URL`); this flag only controls the rollout of payments on an instance
 * that has one. While it is off (or PostHog is absent — local dev, CI, ad blockers) the page
 * shows the licence and the seats, as before the portal. A self-hosted instance, which has no
 * portal, keeps its « set by your administrator » note whatever the flag says.
 */
export const SUBSCRIPTION_PORTAL_FEATURE_FLAG = 'subscription-portal'

/**
 * Whether the payment card and the way to the portal may be shown. Defaults to FALSE —
 * `useFeatureFlagEnabled` returns `undefined` while flags load, and an unreleased payment
 * flow must never flash because analytics was slow.
 */
export function useSubscriptionPortalFeature(): boolean {
  return useFeatureFlagEnabled(SUBSCRIPTION_PORTAL_FEATURE_FLAG) === true
}
