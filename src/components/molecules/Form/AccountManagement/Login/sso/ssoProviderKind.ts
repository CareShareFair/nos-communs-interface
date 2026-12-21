import { sanitizeDedicatedDomainUrl } from '@/auth/ssoRedirect'

/**
 * Which login button a discovered SSO option must render.
 *
 * The values mirror the GraphQL `SsoLoginOptionKind` enum, which API Platform generates from
 * the PHP enum's CASE NAMES (`CustomOidc` / `ProConnect`), not from its snake_case backing
 * values — do not "fix" these to `custom_oidc` / `proconnect`.
 */
export type SsoProviderKind = 'CustomOidc' | 'ProConnect'

/** Everything the login screen needs about a discovered provider. All fields are display-safe. */
export interface SsoLoginOptionView {
  /** Value to send as `kc_idp_hint`. */
  idpAlias: string
  displayName: string
  kind?: SsoProviderKind | string | null
  networkName?: string | null
  networkSlug?: string | null
  networkLogoUrl?: string | null
  /**
   * Absolute URL of the network's dedicated space, when it has one.
   *
   * Its presence is what tells the login screen to send the visitor elsewhere instead of
   * starting the SSO redirect here: on the shared platform an isolated network's session
   * would be pinned out on arrival anyway.
   */
  dedicatedDomainUrl?: string | null
}

/**
 * Resolves which button to render, tolerating a missing `kind`.
 *
 * The fallback on the alias is deliberate defence in depth rather than dead code: it keeps the
 * screen correct against an API deployed before `kind` existed, and against any future option
 * whose `kind` we do not recognise (which must never render as ProConnect, since that button
 * carries State branding).
 */
export function resolveSsoProviderKind(
  option: Pick<SsoLoginOptionView, 'idpAlias' | 'kind'>
): SsoProviderKind {
  if (option.kind === 'ProConnect' || option.kind === 'CustomOidc') {
    return option.kind
  }
  return option.idpAlias === 'proconnect' ? 'ProConnect' : 'CustomOidc'
}

/**
 * Applies the State-SSO feature gate to a discovered option.
 *
 * Pure so the same rule can be used from a hook (useVisibleSsoLoginOption) and from an event
 * handler, without two implementations drifting apart. Returning `null` for a gated ProConnect
 * option is what makes it indistinguishable from "this domain has no SSO".
 */
export function gateSsoLoginOption(
  option: SsoLoginOptionView | null,
  stateSsoEnabled: boolean
): SsoLoginOptionView | null {
  if (!option) {
    return null
  }
  if (resolveSsoProviderKind(option) === 'ProConnect' && !stateSsoEnabled) {
    return null
  }
  return option
}

/**
 * Where a discovered option should send the visitor, when that is not this page.
 *
 * A network served as a dedicated space is logged into on its own domain. Starting the SSO
 * redirect from the shared platform would authenticate the person and then pin them straight
 * back out on arrival — which reads as a broken account rather than as "you are in the wrong
 * place".
 *
 * Returns undefined for every ordinary network, which is the common case: there is nowhere
 * else to go and the login continues here.
 */
export function dedicatedLoginUrl(
  option: Pick<SsoLoginOptionView, 'dedicatedDomainUrl'> | null | undefined
): string | undefined {
  const origin = sanitizeDedicatedDomainUrl(option?.dedicatedDomainUrl)

  return origin === undefined ? undefined : `${origin}/login`
}
