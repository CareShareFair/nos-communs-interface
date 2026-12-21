import {
  type BuilderCircleLinks,
  type CommunityKind,
} from './networkGraphUtils'

/*
 * Parent/child links drawn on the network graph: which way a link goes when the user drops
 * a handle from one community onto another. Pure helpers, no React.
 */

/**
 * Rank of a kind in the territory: services and towns sit above associations and the
 * other communities. A lower rank becomes the parent.
 */
const KIND_RANK: Record<CommunityKind, number> = {
  service: 0,
  town: 0,
  association: 1,
  other: 1,
}

export type LinkableCircle = BuilderCircleLinks & { kind: CommunityKind }

/** Parent ids of each circle, read from both sides of the relation. */
export const parentMap = (circles: BuilderCircleLinks[]) => {
  const parents = new Map<string, Set<string>>()
  const add = (parent: string, child: string) => {
    if (!parents.has(child)) parents.set(child, new Set())
    parents.get(child)!.add(parent)
  }
  circles.forEach((circle) => {
    circle.parentIds.forEach((parentId) => add(parentId, circle.id))
    circle.childIds.forEach((childId) => add(circle.id, childId))
  })
  return parents
}

/** Every ancestor of `id` (parents, grandparents…), cycles in the data included. */
export const ancestorsOf = (
  id: string,
  parents: ReadonlyMap<string, ReadonlySet<string>>
) => {
  const seen = new Set<string>()
  const stack = [...(parents.get(id) ?? [])]
  while (stack.length) {
    const next = stack.pop()!
    if (seen.has(next)) continue
    seen.add(next)
    stack.push(...(parents.get(next) ?? []))
  }
  return seen
}

export type LinkResolution =
  | { ok: true; parentId: string; childId: string }
  | { ok: false; reason: 'same' | 'exists' }

/**
 * Direction of a link dropped from `sourceId` onto `targetId`:
 * 1. an ancestor stays above: dropping on a grandparent makes it the parent, dropping on a
 *    grandchild makes it the child (never a cycle);
 * 2. otherwise the kind decides: a service or a town is the parent of an association;
 * 3. otherwise the gesture does: the community the link is drawn from is the parent.
 * A link that already exists is refused.
 */
export const resolveLink = (
  sourceId: string,
  targetId: string,
  circles: LinkableCircle[]
): LinkResolution => {
  if (sourceId === targetId) return { ok: false, reason: 'same' }
  const parents = parentMap(circles)
  const kinds = new Map(circles.map((circle) => [circle.id, circle.kind]))

  let parentId = sourceId
  let childId = targetId
  if (ancestorsOf(sourceId, parents).has(targetId)) {
    parentId = targetId
    childId = sourceId
  } else if (!ancestorsOf(targetId, parents).has(sourceId)) {
    const sourceRank = KIND_RANK[kinds.get(sourceId) ?? 'other']
    const targetRank = KIND_RANK[kinds.get(targetId) ?? 'other']
    if (targetRank < sourceRank) {
      parentId = targetId
      childId = sourceId
    }
  }

  if (parents.get(childId)?.has(parentId))
    return { ok: false, reason: 'exists' }
  return { ok: true, parentId, childId }
}
