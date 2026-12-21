/**
 * Pure helpers for the network builder (graph + quick-create panel): community kinds,
 * colours, deduplicated edges, node sizes and seed positions. No React, no d3.
 */

/** Visual family of a community on the network graph. */
export type CommunityKind = 'service' | 'town' | 'association' | 'other'

export type GraphNodeKind = CommunityKind | 'network'

/** Brand colours of each kind (same in light and dark mode, they sit on neutral cards). */
export const KIND_COLORS: Record<GraphNodeKind, string> = {
  network: '#FFDE59',
  service: '#1A66FF',
  town: '#D81E7D',
  association: '#38A169',
  other: '#718096',
}

/** Kinds that can be created straight from the builder panel, with the API type value. */
export const QUICK_CREATE_TYPES = {
  service: 'public_service',
  town: 'local_authority',
  association: 'association',
} as const satisfies Record<Exclude<CommunityKind, 'other'>, string>

export type QuickCreateKind = keyof typeof QUICK_CREATE_TYPES

/**
 * Maps the GraphQL `CommunityType` enum (exposed by case NAME, e.g. `PublicService`) to a kind.
 * Also accepts the snake_case value so callers never have to care which one they hold.
 */
export const kindFromType = (type?: string | null): CommunityKind => {
  switch (type) {
    case 'PublicService':
    case 'public_service':
      return 'service'
    case 'LocalAuthority':
    case 'local_authority':
      return 'town'
    case 'Association':
    case 'association':
      return 'association'
    default:
      return 'other'
  }
}

/**
 * i18n key suffix under `communities.new.type.*` for a `CommunityType` enum name
 * (`LocalAuthority` → `localAuthority`). Null when the type is unknown.
 */
export const typeI18nKey = (type?: string | null): string | null => {
  if (!type) return null
  if (type.includes('_')) {
    return type.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())
  }
  return type.charAt(0).toLowerCase() + type.slice(1)
}

/** One or two uppercase initials (« Estuaire Métropole » → « EM », « Vauclair » → « VA »). */
export const initials = (name: string): string => {
  const words = name
    .trim()
    .split(/[\s\-'’]+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word))
  if (words.length === 0) return '?'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[1][0]).toUpperCase()
}

/** Minimal circle shape the builder needs: ids of its parents and children. */
export type BuilderCircleLinks = {
  id: string
  parentIds: string[]
  childIds: string[]
}

export type GraphEdge = {
  /** Stable key: `${source}->${target}`. */
  id: string
  source: string
  target: string
}

export const edgeId = (source: string, target: string) => `${source}->${target}`

/**
 * Builds the graph edges, each one exactly once:
 * - parent → child when both are part of the displayed set (read from either side of the relation);
 * - network → circle when the circle has no parent inside the displayed set.
 */
export const buildEdges = (
  networkId: string,
  circles: BuilderCircleLinks[]
): GraphEdge[] => {
  const ids = new Set(circles.map((circle) => circle.id))
  const edges = new Map<string, GraphEdge>()
  const add = (source: string, target: string) => {
    if (source === target) return
    const id = edgeId(source, target)
    if (!edges.has(id)) edges.set(id, { id, source, target })
  }

  circles.forEach((circle) => {
    circle.parentIds.forEach((parentId) => {
      if (ids.has(parentId)) add(parentId, circle.id)
    })
    circle.childIds.forEach((childId) => {
      if (ids.has(childId)) add(circle.id, childId)
    })
  })

  const hasParent = new Set(
    Array.from(edges.values()).map((edge) => edge.target)
  )
  circles.forEach((circle) => {
    if (!hasParent.has(circle.id)) add(networkId, circle.id)
  })

  return Array.from(edges.values())
}

export type Size = { width: number; height: number }

export const NETWORK_NODE_SIZE: Size = { width: 240, height: 56 }

/** Approximate rendered size of a community card, used by the collision force. */
export const communityNodeSize = (name: string): Size => ({
  width: Math.round(Math.min(220, Math.max(140, 76 + name.length * 7))),
  height: 46,
})

export type Point = { x: number; y: number }

export type PlacedRect = Point & Size

export type GroupableCircle = {
  id: string
  name: string
  type?: string | null
  parentIds: string[]
}

export type GroupedCircles<T extends GroupableCircle> = {
  services: T[]
  towns: Array<{
    town: T
    associations: Array<{ circle: T; multiParent: boolean }>
  }>
  /** Everything else, associations without a town parent included. */
  others: T[]
}

const byName = <T extends { name: string }>(a: T, b: T) =>
  a.name.localeCompare(b.name)

/**
 * Groups the network's circles for the builder panel: services, towns with their
 * associations (an association linked to several towns appears under each), then the rest.
 */
export const groupCircles = <T extends GroupableCircle>(
  circles: T[]
): GroupedCircles<T> => {
  const ids = new Set(circles.map((circle) => circle.id))
  const services = circles
    .filter((circle) => kindFromType(circle.type) === 'service')
    .sort(byName)
  const towns = circles
    .filter((circle) => kindFromType(circle.type) === 'town')
    .sort(byName)
  const townIds = new Set(towns.map((town) => town.id))
  const placed = new Set<string>()

  const townGroups = towns.map((town) => ({
    town,
    associations: circles
      .filter(
        (circle) =>
          kindFromType(circle.type) === 'association' &&
          circle.parentIds.includes(town.id)
      )
      .sort(byName)
      .map((circle) => {
        placed.add(circle.id)
        return {
          circle,
          multiParent:
            circle.parentIds.filter((parentId) => ids.has(parentId)).length > 1,
        }
      }),
  }))

  const others = circles
    .filter((circle) => {
      const kind = kindFromType(circle.type)
      if (kind === 'service' || townIds.has(circle.id)) return false
      return !placed.has(circle.id)
    })
    .sort(byName)

  return { services, towns: townGroups, others }
}
