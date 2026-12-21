/**
 * Typed views over the JSON payloads returned by the material sharing API
 * (materialSharingScope / materialSharingCandidatesPage / materialSharingCandidateIris).
 */

export interface SharingNetworkRef {
  iri: string
  slug: string
  name: string
}

export interface SharingCandidateNode {
  iri: string
  slug: string
  name: string
  logoUrl: string | null
  insurance: {
    validatedAt: string | null
    expiresAt: string | null
  } | null
  /** Scope networks the circle belongs to, minus the section being rendered. */
  networks: SharingNetworkRef[]
  isOwner: boolean
  /** "Parent › Child" caption, filled in flat search results only. */
  parentPath: string | null
  children: SharingCandidateNode[]
}

export interface SharingSummaryNetwork {
  iri: string
  slug: string
  name: string
  /** Network's primary color (hex), drives the section's left rail. */
  primaryColor: string | null
  logoUrl: string | null
  totalCandidates: number
  totalRoots: number
  enabledCount: number
  readOnly: boolean
  readOnlyReason: 'otherNetworkContext' | 'circleNotInNetwork' | null
}

export interface SharingSummary {
  mode: 'personal' | 'owners'
  totalCandidates: number
  enabledCount: number
  networks: SharingSummaryNetwork[]
  withoutNetwork: {
    totalCandidates: number
    totalRoots: number
    enabledCount: number
  }
  outOfScope: Array<{
    iri: string
    slug: string
    name: string
    logoUrl: string | null
  }>
  /**
   * Shares towards communities this reader may not see at all — a dedicated space that does not
   * include them. A number rather than entries because there is nothing to render: no name, no
   * logo, no row to toggle. Optional so an older payload simply reads as none.
   */
  outOfScopeUnreadable?: number
}

export interface SharingCandidateIri {
  iri: string
  slug: string
  name: string
  isOwner: boolean
  networkIris: string[]
}

/**
 * Section identifiers used by filters and pagination: a network slug,
 * the networkless bucket, the enabled view or the out-of-scope view.
 */
export const SECTION_WITHOUT_NETWORK = 'nonet'
export const SECTION_ALL = 'all'
export const SECTION_ENABLED = 'on'
export const SECTION_OUT_OF_SCOPE = 'out'

export const SHARING_ROOTS_PER_PAGE = 6
export const SHARING_SEARCH_PER_PAGE = 10
/** Above this many targets, a bulk action asks for confirmation. */
export const SHARING_BULK_CONFIRM_THRESHOLD = 30

export function parseSharingSummary(
  json: string | undefined
): SharingSummary | null {
  if (!json) return null
  try {
    return JSON.parse(json) as SharingSummary
  } catch {
    return null
  }
}

export function parseSharingNodes(
  json: string | undefined
): SharingCandidateNode[] {
  if (!json) return []
  try {
    return JSON.parse(json) as SharingCandidateNode[]
  } catch {
    return []
  }
}

export function parseSharingIris(
  json: string | undefined
): SharingCandidateIri[] {
  if (!json) return []
  try {
    return JSON.parse(json) as SharingCandidateIri[]
  } catch {
    return []
  }
}

/** Network slug → read-only, from the server summary. */
export function buildNetworkReadOnlyMap(
  summary: SharingSummary | null
): Map<string, boolean> {
  const map = new Map<string, boolean>()
  summary?.networks.forEach((network) => {
    map.set(network.slug, network.readOnly)
  })
  return map
}

/** True when the scope has networks and every one of them is read-only. */
export function isWholeScopeReadOnly(summary: SharingSummary | null): boolean {
  const networks = summary?.networks ?? []
  return networks.length > 0 && networks.every((network) => network.readOnly)
}

/**
 * Read-only state of a candidate in the FLAT views (search results, enabled
 * view), where there is no section to inherit it from: a community is editable
 * as soon as one of its scope networks is editable.
 *
 * `fallbackReadOnly` covers candidates whose networks are not known yet (the
 * enabled view enriches them asynchronously): failing open there would expose
 * a live toggle for a community the context forbids editing.
 */
export function isCandidateReadOnly(
  networks: SharingNetworkRef[],
  readOnlyByNetwork: Map<string, boolean>,
  fallbackReadOnly = false
): boolean {
  if (networks.length === 0) return fallbackReadOnly
  return networks.every(
    (network) => readOnlyByNetwork.get(network.slug) === true
  )
}

export function countNodesInTree(nodes: SharingCandidateNode[]): number {
  let total = 0
  for (const node of nodes) {
    total += 1 + countNodesInTree(node.children)
  }
  return total
}

export function slugFromCircleIri(iri: string): string {
  const parts = iri.split('/')
  return parts[parts.length - 1] || iri
}
