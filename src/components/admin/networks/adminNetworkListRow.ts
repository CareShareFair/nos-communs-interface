import type { AdminNetworksList_NetworkFragment } from '@/graphql/api/generated'

/** The access state of a network (`access`): derived from its licence, never its billing. */
export type NetworkAccess = 'open' | 'grace' | 'cut'

/**
 * A row of the networks list: the network as `adminNetworks(spec:)` serves it, with the
 * admin-only counters and access state the server hydrates per page (null for non-admins).
 */
export type AdminNetworkListRow = Omit<
  AdminNetworksList_NetworkFragment,
  'access'
> & {
  readonly access?: NetworkAccess
}
