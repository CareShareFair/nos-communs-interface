import { googleIdpAlias, microsoftIdpAlias } from '@/auth/ssoProviders'

export type SocialProviderId = 'google' | 'microsoft'

export interface SocialProvider {
  id: SocialProviderId
  /** Brand name, shown verbatim — never translated, like "ProConnect". */
  label: string
  /**
   * Keycloak alias to send as `kc_idp_hint`, or null when this instance has no such broker.
   * A null alias renders a disabled "coming soon" pill rather than hiding the provider: the
   * design shows them, and a dead button would be worse than an honest one.
   */
  alias: string | null
}

/**
 * Providers offered as pills on the "unrecognized domain" step.
 *
 * FranceConnect is deliberately NOT here: the DSFR charter forbids re-cropping its logo or
 * shrinking its button, so it gets a full DsfrConnectButton instead (see FranceConnectButton).
 * Microsoft 365 is double-gated: the `sso-microsoft` PostHog flag decides whether the pill
 * renders at all (filtered by useVisibleSocialProviders — now rolled out to everyone, kept as
 * a kill-switch), and this env alias decides whether it is clickable rather than "coming soon".
 */
export function configuredSocialProviders(): SocialProvider[] {
  return [
    { id: 'google', label: 'Google', alias: googleIdpAlias() },
    { id: 'microsoft', label: 'Microsoft 365', alias: microsoftIdpAlias() },
  ]
}
