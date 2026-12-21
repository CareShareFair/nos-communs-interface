import { posthog } from 'posthog-js'

import { AuthUser__UserFragment as User } from '@/graphql/api/generated'

import {
  buildPostHogPersonProperties,
  emailDomain,
  isLegacyDistinctId,
  pseudonymousId,
} from './privacy'

function isPostHogActive(): boolean {
  return posthog.__loaded
}

export const PostHogService = {
  identify(user: User): void {
    const distinctId = pseudonymousId(user)
    if (!isPostHogActive() || !distinctId) return

    // Browsers identified before the switch to UUIDs still carry `/users/<first-last>` as
    // their distinct id. Starting over from an anonymous id means the UUID gets a person of
    // its own instead of inheriting one keyed by the person's name.
    if (isLegacyDistinctId(posthog.get_distinct_id())) {
      posthog.reset()
    }

    // Flag overrides are sticky on the client and identify() does not clear them, so the
    // domain set on the login screen survives every later identity change. That is how an
    // admin who impersonates a customer keeps evaluating flags as @communo.app and shows
    // them internal-only UI inside their own space. Whoever we have just identified is the
    // authority on this, so it is restated here rather than left to the last screen that
    // happened to set it.
    const domain = emailDomain(user.email)
    if (domain) {
      posthog.setPersonPropertiesForFlags({ email_domain: domain }, true)
    } else {
      // No domain to assert. Clearing this one key beats leaving the previous person's
      // behind — and only this key, since other overrides are not ours to drop. Local only:
      // `unsetPersonProperties()` would also `$unset` it on whoever is identified right now,
      // the previous person. (posthog-js 1.44x moved this method onto `featureFlags`.)
      posthog.featureFlags?.unsetPersonPropertiesForFlags(
        ['email_domain'],
        true
      )
    }

    // Allowlisted properties only (see privacy.ts). On an already identified browser,
    // identify() sends them as a `$set`, so no separate setPersonProperties() call.
    posthog.identify(distinctId, buildPostHogPersonProperties(user))
  },

  /**
   * Makes an email DOMAIN available to feature-flag evaluation without identifying anyone.
   *
   * This is what lets the login screen — which runs before authentication, with no distinct
   * person — evaluate a flag restricted to internal staff. Only the domain is sent, never the
   * address the visitor typed: the flag conditions only ever need the domain, and PostHog has
   * no business receiving a stranger's email.
   *
   * No-op when the domain cannot be read, so a partially typed address sends nothing.
   */
  setEmailDomainForFlags(email: string | null | undefined): void {
    if (!isPostHogActive()) return
    const domain = emailDomain(email)
    if (!domain) return
    posthog.setPersonPropertiesForFlags({ email_domain: domain }, true)
  },

  alias(distinctId: string): void {
    if (!isPostHogActive()) return
    posthog.alias(distinctId)
  },

  reset(): void {
    if (!isPostHogActive()) return
    posthog.reset()
  },

  capture(
    event: string,
    properties?: Record<string, any>,
    options?: { sendBeacon?: boolean }
  ): void {
    if (!isPostHogActive()) return
    // sendBeacon survives the page being closed, which a plain request does not.
    posthog.capture(
      event,
      properties,
      options?.sendBeacon ? { transport: 'sendBeacon' } : undefined
    )
  },

  /**
   * Reports an error to PostHog error tracking. Unhandled errors are captured on their own
   * (`capture_exceptions`); this is for the ones the code catches. The `before_send` gate
   * masks messages and URLs (see privacy.ts).
   */
  captureException(error: unknown, properties?: Record<string, any>): void {
    if (!isPostHogActive()) return
    posthog.captureException(error, properties)
  },

  setPersonProperties(properties: Record<string, any>): void {
    if (!isPostHogActive()) return
    posthog.setPersonProperties(properties)
  },

  group(
    groupType: string,
    groupKey: string,

    properties?: Record<string, any>
  ): void {
    if (!isPostHogActive()) return
    posthog.group(groupType, groupKey, properties)
  },

  /**
   * Attaches the next events to the given network and community (PostHog groups), or to
   * none. Keys are UUIDs, as on the server, so both sides land on the same group. Group
   * properties come from the API's nightly snapshot, not from here.
   */
  setGroups(groups: {
    network?: string | null
    community?: string | null
  }): void {
    if (!isPostHogActive()) return
    const current = posthog.getGroups() as Record<string, string | undefined>
    const next = {
      network: groups.network ?? undefined,
      community: groups.community ?? undefined,
    }
    if (
      current.network === next.network &&
      current.community === next.community
    ) {
      return
    }
    posthog.resetGroups()
    if (next.network) posthog.group('network', next.network)
    if (next.community) posthog.group('community', next.community)
  },
}
