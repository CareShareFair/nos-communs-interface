import { useLazyQuery } from '@apollo/client/react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { SsoIdentityProviderForEmailDocument } from '@/graphql/api/generated'

import {
  canSpendSsoDiscoveryRequest,
  exhaustSsoDiscoveryBudgetFor,
  spendSsoDiscoveryRequest,
} from './ssoDiscoveryBudget'
import {
  invalidateSsoDiscoveryCache,
  readSsoDiscoveryCache,
  writeSsoDiscoveryCache,
} from './ssoDiscoveryCache'
import type { SsoLoginOptionView } from './ssoProviderKind'
import { extractEmailDomain } from './ssoUtils'

/** Debounce while typing. `resolveNow()` bypasses it entirely (explicit submit/blur). */
const DISCOVERY_DEBOUNCE_MS = 500
/** Back-off applied after a server 429 before any further live discovery. */
const RATE_LIMIT_COOLDOWN_MS = 60_000

interface UseSsoEmailDiscoveryOptions {
  /**
   * Whether discovery is allowed to run at all. Set to `false` while the
   * login form is outside the credentials phase (e.g. during OTP entry):
   * `discover()` becomes a no-op, any already-pending debounce timer is
   * cancelled immediately, and any in-flight query result is ignored on
   * arrival instead of updating state. Defaults to `true`.
   */
  enabled?: boolean
}

interface UseSsoEmailDiscoveryResult {
  /** Debounced lookup, safe to call on every keystroke. */
  discover: (email: string) => void
  /**
   * Immediate lookup, for an explicit user action (pressing Continue/Enter). Resolves to the
   * option, or `null` for "no SSO here / could not tell" — the caller then falls through to
   * the password step. Never rejects.
   */
  resolveNow: (email: string) => Promise<SsoLoginOptionView | null>
  option: SsoLoginOptionView | null
  checking: boolean
  reset: () => void
}

function toOptionView(raw: unknown): SsoLoginOptionView | null {
  if (raw === null || typeof raw !== 'object') {
    return null
  }
  const candidate = raw as Partial<SsoLoginOptionView>
  if (!candidate.idpAlias || !candidate.displayName) {
    return null
  }
  return {
    idpAlias: candidate.idpAlias,
    displayName: candidate.displayName,
    kind: candidate.kind ?? null,
    networkName: candidate.networkName ?? null,
    networkSlug: candidate.networkSlug ?? null,
    networkLogoUrl: candidate.networkLogoUrl ?? null,
    dedicatedDomainUrl: candidate.dedicatedDomainUrl ?? null,
  }
}

/**
 * Detects the discovery endpoint's rate-limit refusal.
 *
 * Verified against the real API: it answers HTTP 200 with a GraphQL error whose `message` is
 * EMPTY and whose status lives in `extensions.status` — so matching on the message alone (the
 * obvious implementation) would never fire. Several nested shapes are checked because Apollo
 * wraps GraphQL errors differently across versions and link stacks; the message check stays as
 * a last resort for a transport that surfaces the status as text instead.
 */
function isRateLimitError(error: unknown): boolean {
  const candidates: unknown[] = [error]
  if (error !== null && typeof error === 'object') {
    const wrapper = error as {
      errors?: unknown[]
      graphQLErrors?: unknown[]
    }
    candidates.push(...(wrapper.errors ?? []), ...(wrapper.graphQLErrors ?? []))
  }

  for (const candidate of candidates) {
    if (candidate !== null && typeof candidate === 'object') {
      const status = (candidate as { extensions?: { status?: unknown } })
        .extensions?.status
      if (status === 429 || status === '429') {
        return true
      }
    }
  }

  const message = error instanceof Error ? error.message : String(error ?? '')
  return message.includes('429') || /too\s*many\s*requests/i.test(message)
}

/**
 * Looks up whether an email's domain is bound to an SSO provider (a network's own OIDC
 * connector, or ProConnect), so the login form can offer the right button.
 *
 * Runs *while the user types*, which makes request economy the central concern — the API allows
 * only 10 discovery requests per minute per IP, and a whole town hall shares one. Five layers
 * keep us well under it:
 *  1. `extractEmailDomain` returns null for anything that isn't a complete address, so a
 *     partial `marie@bplc` costs nothing;
 *  2. a per-domain cache (see ssoDiscoveryCache) that also remembers NEGATIVE answers, applied
 *     synchronously so a cached hit needs no debounce and no request at all;
 *  3. a 500ms debounce, plus in-flight de-duplication per domain;
 *  4. a client-side sliding-window budget (see ssoDiscoveryBudget);
 *  5. on a server 429, a hard cooldown that stops live discovery until the next explicit
 *     `resolveNow()`.
 *
 * Silent failure by design: a discovery error or slow response must never block the password
 * login flow. Errors are swallowed (at most logged) AND un-cached, so a hiccup cannot leave a
 * domain permanently marked "no SSO".
 *
 * Guarded against stale results: once the hook unmounts, `enabled` turns false, or the input
 * moved on to a different domain, an in-flight result is discarded instead of updating state.
 */
export function useSsoEmailDiscovery({
  enabled = true,
}: UseSsoEmailDiscoveryOptions = {}): UseSsoEmailDiscoveryResult {
  const [option, setOption] = useState<SsoLoginOptionView | null>(null)
  const [checking, setChecking] = useState(false)
  const currentDomainRef = useRef<string | null>(null)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const inFlightRef = useRef(
    new Map<string, Promise<SsoLoginOptionView | null>>()
  )
  // Whether a discovery result is still relevant: false once the hook is unmounted or
  // `enabled` is false. Checked before every setState so a stale in-flight result can't apply.
  const isRelevantRef = useRef(enabled)
  // Set after a 429: live (typing-triggered) discovery stops for this page session, while an
  // explicit Continue can still try once the cooldown elapsed.
  const liveDiscoveryBlockedRef = useRef(false)

  const [runQuery] = useLazyQuery(SsoIdentityProviderForEmailDocument, {
    errorPolicy: 'all',
    // Same rationale as NetworkSsoLoginView: never let the persisted Apollo
    // cache serve a stale discovery `null` without a network round-trip —
    // SSO can be (de)activated by network admins at any time. Request economy
    // is handled by our own per-domain cache instead.
    fetchPolicy: 'network-only',
  })

  const clearPendingTimeout = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
  }

  const reset = useCallback(() => {
    clearPendingTimeout()
    currentDomainRef.current = null
    setOption(null)
    setChecking(false)
  }, [])

  // Keep isRelevantRef in sync with `enabled`, and react to it turning false
  // (e.g. the login form switching from the credentials phase to the OTP
  // phase) by cancelling any pending debounce timer right away — this is
  // what stops a request scheduled just before the switch from firing while
  // the OTP phase is active. Also runs on unmount, so a discovery still in
  // flight at that point can't update state afterwards.
  useEffect(() => {
    isRelevantRef.current = enabled
    if (!enabled) {
      reset()
    }
    return () => {
      isRelevantRef.current = false
      clearPendingTimeout()
    }
  }, [enabled, reset])

  /** Fires (or joins) the actual query for a domain, and maintains the cache. */
  const query = useCallback(
    (email: string, domain: string): Promise<SsoLoginOptionView | null> => {
      const joined = inFlightRef.current.get(domain)
      if (joined) {
        return joined
      }

      if (!canSpendSsoDiscoveryRequest()) {
        // Budget exhausted: behave exactly like "no SSO for this domain" without caching that
        // as a fact, so a later attempt can still resolve it properly.
        return Promise.resolve(null)
      }

      spendSsoDiscoveryRequest()
      setChecking(true)

      const promise = runQuery({ variables: { email } })
        .then((result) => {
          // With errorPolicy 'all' a failure RESOLVES with { data: undefined, error } instead of
          // rejecting, so this branch must handle errors too. Missing that is how a single 429
          // used to get memoized as "this domain has no SSO" until the tab was reloaded.
          if (result.error) {
            throw result.error
          }
          const resolved = toOptionView(result.data?.byEmailSsoLoginOption)
          writeSsoDiscoveryCache(domain, resolved)
          return resolved
        })
        .catch((error: unknown) => {
          // Never let a discovery failure surface to the user or block the password login flow.
          console.warn('SSO discovery failed', error)
          invalidateSsoDiscoveryCache(domain)
          if (isRateLimitError(error)) {
            exhaustSsoDiscoveryBudgetFor(RATE_LIMIT_COOLDOWN_MS)
            liveDiscoveryBlockedRef.current = true
          }
          return null
        })
        .finally(() => {
          inFlightRef.current.delete(domain)
          if (isRelevantRef.current) {
            setChecking(false)
          }
        })

      inFlightRef.current.set(domain, promise)
      return promise
    },
    [runQuery]
  )

  /** Applies a resolved option, unless the input has since moved to another domain. */
  const applyIfStillCurrent = useCallback(
    (domain: string, resolved: SsoLoginOptionView | null) => {
      if (!isRelevantRef.current || currentDomainRef.current !== domain) {
        return
      }
      setOption(resolved)
    },
    []
  )

  const discover = useCallback(
    (email: string) => {
      if (!enabled) {
        return
      }

      const domain = extractEmailDomain(email)
      const previousDomain = currentDomainRef.current
      clearPendingTimeout()
      currentDomainRef.current = domain

      // SECURITY-adjacent: the moment the typed domain changes, the previously resolved option
      // stops applying. Keeping it would offer network A's SSO button — and network A's logo and
      // name — for an address at network B, and send the user off to a broker that will refuse
      // them. Clear it eagerly, before any cache lookup or debounce.
      if (domain !== previousDomain) {
        setOption(null)
      }

      if (!domain) {
        // Not a complete address (yet): nothing to look up, and no provider to offer.
        return
      }

      const cached = readSsoDiscoveryCache(domain)
      if (cached) {
        // Synchronous: the notice/button reappears instantly and costs no request.
        setOption(cached.option)
        return
      }

      if (liveDiscoveryBlockedRef.current) {
        // Rate-limited earlier: stay quiet while typing, but leave resolveNow() able to retry.
        // The option is already cleared above, so nothing stale survives the cooldown.
        return
      }

      timeoutRef.current = setTimeout(() => {
        void query(email, domain).then((resolved) => {
          applyIfStillCurrent(domain, resolved)
        })
      }, DISCOVERY_DEBOUNCE_MS)
    },
    [enabled, query, applyIfStillCurrent]
  )

  const resolveNow = useCallback(
    async (email: string): Promise<SsoLoginOptionView | null> => {
      if (!enabled) {
        return null
      }

      const domain = extractEmailDomain(email)
      clearPendingTimeout()
      currentDomainRef.current = domain

      if (!domain) {
        setOption(null)
        return null
      }

      const cached = readSsoDiscoveryCache(domain)
      if (cached) {
        setOption(cached.option)
        return cached.option
      }

      const resolved = await query(email, domain)
      applyIfStillCurrent(domain, resolved)
      return resolved
    },
    [enabled, query, applyIfStillCurrent]
  )

  return { discover, resolveNow, option, checking, reset }
}
