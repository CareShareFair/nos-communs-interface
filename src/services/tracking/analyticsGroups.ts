import type { AuthUser__UserFragment as User } from '@/graphql/api/generated'

/**
 * The PostHog groups of the current context: the community or network the person is acting
 * in. Keys are the UUIDs (`_Id`), the ones the API's events and nightly snapshot use, so the
 * browser and the server land on the same group. A personal context has no group.
 */
export function analyticsGroupsFor(
  user:
    Pick<User, 'circleMemberships' | 'networkMemberships'> | null | undefined,
  contextIri: string | null
): { network: string | null; community: string | null } {
  const none = { network: null, community: null }
  if (!user || !contextIri) return none

  const slug = contextIri.match(/\/(circles|networks)\/([^/?#]+)/)
  if (!slug) return none
  const [, kind, key] = slug

  if (kind === 'circles') {
    const circle = user.circleMemberships?.edges
      ?.map((edge) => edge?.node?.circle)
      .find((c) => c?.slug === key || c?.id === contextIri)
    return { network: null, community: circle?._Id ?? null }
  }

  const network = user.networkMemberships?.edges
    ?.map((edge) => edge?.node?.network)
    .find((n) => n?.slug === key || n?.id === contextIri)
  return { network: network?._Id ?? null, community: null }
}

/** Which deployment an event comes from: dev and preprod still share the product's project. */
export function appEnvironment(
  hostname: string
): 'production' | 'preprod' | 'development' {
  if (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.test')
  ) {
    return 'development'
  }
  if (/(^|\.)preprod\./.test(hostname) || hostname.startsWith('preprod.')) {
    return 'preprod'
  }
  return 'production'
}
