import { LicenceExpiryState } from '@/graphql/api/generated'

/**
 * Where a network's licence stands on its expiry timeline, as its managers are shown it.
 *
 * A licence that reaches its end date unpaid keeps working for a grace period; at the cut-off
 * the paid features and the sharing between the network's communities stop until it is paid.
 * The API says which (`expiryState`) and when (`cutoffAt`); this decides what the banner says
 * and offers. Kept pure so the rules are tested without rendering anything.
 */
export type LicenceExpirySubscription = {
  expiryState?: LicenceExpiryState | null
  endDate?: string | null
  cutoffAt?: string | null
  postponementsLeft?: number | null
  portalAvailable?: boolean | null
}

export type LicenceExpiryNotice =
  | { kind: 'none' }
  | {
      kind: 'grace'
      endDate: string | null
      cutoffAt: string
      postponementsLeft: number
      /** How the manager pays: the portal hand-off, or a word with the Communo team. */
      payment: 'portal' | 'contact'
    }
  | {
      kind: 'cutOff'
      endDate: string | null
      cutoffAt: string | null
      payment: 'portal' | 'contact'
    }

/**
 * The notice for `subscription`, or none. `paymentsEnabled` is the `subscription-portal` flag:
 * the portal is only offered when the instance has one and the flag lets payments through;
 * otherwise the manager is invited to contact the team, never left without a way out.
 */
export const licenceExpiryNotice = (
  subscription: LicenceExpirySubscription | null | undefined,
  paymentsEnabled: boolean
): LicenceExpiryNotice => {
  if (!subscription) return { kind: 'none' }

  const payment =
    subscription.portalAvailable && paymentsEnabled ? 'portal' : 'contact'
  const endDate = subscription.endDate ?? null

  if (subscription.expiryState === LicenceExpiryState.Grace) {
    // A grace period always has its cut-off; without one there is nothing to announce.
    if (!subscription.cutoffAt) return { kind: 'none' }

    return {
      kind: 'grace',
      endDate,
      cutoffAt: subscription.cutoffAt,
      postponementsLeft: Math.max(0, subscription.postponementsLeft ?? 0),
      payment,
    }
  }

  if (subscription.expiryState === LicenceExpiryState.CutOff) {
    return {
      kind: 'cutOff',
      endDate,
      cutoffAt: subscription.cutoffAt ?? null,
      payment,
    }
  }

  return { kind: 'none' }
}

/** A date of the timeline as the managers read it: « 16 mars 2027 ». */
export const formatLicenceDate = (
  value: string | null | undefined,
  language: string
): string => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return new Intl.DateTimeFormat(language, {
    dateStyle: 'long',
    timeZone: 'Europe/Paris',
  }).format(date)
}

/**
 * The networks among `networks` whose sharing is suspended, once each: what a member is told
 * when the other communities' materials are hidden from them.
 */
export const suspendedSharingNetworks = <
  T extends {
    id: string
    name?: string | null
    sharingActive?: boolean | null
  },
>(
  networks: ReadonlyArray<T | null | undefined>
): T[] => {
  const seen = new Map<string, T>()
  for (const network of networks) {
    if (network && network.sharingActive === false && !seen.has(network.id)) {
      seen.set(network.id, network)
    }
  }

  return [...seen.values()]
}
