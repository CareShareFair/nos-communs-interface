import { useFeatureFlagEnabled } from 'posthog-js/react'

/**
 * PostHog flag gating the customisable contract templates: the network "Documents" settings
 * screen, the template editor, and the template/signatories sections of a community's
 * "Documents de réservation" page.
 *
 * Plan entitlement is the back's business (`hasContractTemplatesFeature` on networks and
 * communities, Signature plan); this flag only controls the progressive rollout of the
 * screens. While it is off (or PostHog is absent — local dev, CI, ad blockers) the nav entry
 * shows as a disabled "Bientôt" teaser and the pages render nothing.
 */
export const CONTRACT_TEMPLATES_FEATURE_FLAG = 'contract-templates'

/**
 * Whether the contract templates screens may be shown. Defaults to FALSE —
 * `useFeatureFlagEnabled` returns `undefined` while flags load, and an unreleased screen
 * must never flash because analytics was slow.
 */
export function useContractTemplatesFeature(): boolean {
  return useFeatureFlagEnabled(CONTRACT_TEMPLATES_FEATURE_FLAG) === true
}
