import { useStateSsoFeature } from '@/hooks/featureFlags'

import type { SsoLoginOptionView } from './ssoProviderKind'
import { gateSsoLoginOption } from './ssoProviderKind'

/**
 * Filters out a discovered ProConnect option while the State-SSO feature flag is off.
 *
 * Single choke point on purpose: returning `null` here makes the whole ProConnect branch
 * disappear at once — the official button, the "recognized public-sector address" notice, and
 * the network logo/name branding that the option drives — instead of each consumer having to
 * remember its own flag check. Anything that forgot the flag would leak an unvalidated
 * integration to the public login page.
 *
 * A network's own OIDC connector is unaffected: it is a shipped feature.
 */
export function useVisibleSsoLoginOption(
  option: SsoLoginOptionView | null
): SsoLoginOptionView | null {
  return gateSsoLoginOption(option, useStateSsoFeature())
}
