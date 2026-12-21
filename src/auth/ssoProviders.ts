import { env } from '@/config/env'

/**
 * Keycloak alias of the Google IdP (kc_idp_hint). Undefined, empty or
 * whitespace-only → null, so the Google button stays hidden. An empty string is
 * a common "not configured" value (e.g. `NEXT_PUBLIC_KEYCLOAK_GOOGLE_IDP_ALIAS=`
 * in .env); returning null here keeps every caller consistent instead of some
 * treating "" as a real alias.
 */
export function googleIdpAlias(): string | null {
  const alias = env.KEYCLOAK_GOOGLE_IDP_ALIAS?.trim()
  return alias ? alias : null
}

/**
 * Keycloak alias of the Microsoft IdP (kc_idp_hint). Same empty-means-null contract as
 * googleIdpAlias. Note the pill is DOUBLE-gated: this alias makes it clickable, but the
 * `sso-microsoft` PostHog flag decides whether it renders at all.
 */
export function microsoftIdpAlias(): string | null {
  const alias = env.KEYCLOAK_MICROSOFT_IDP_ALIAS?.trim()
  return alias ? alias : null
}
