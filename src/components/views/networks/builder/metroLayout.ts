import {
  type GraphEdge,
  type GraphNodeKind,
  type Point,
  type Size,
} from './networkGraphUtils'

export interface MetroInputNode {
  id: string
  width: number
  height: number
  parentIds: string[]
  kind: GraphNodeKind
}

export interface MetroLayoutResult {
  positions: Map<string, Point>
  /**
   * When a node sits on a vertical Metro Station Rail (stacked vertically under its parent),
   * stores the X coordinate of that rail in the empty left gutter so its edge routes cleanly
   * down the rail and into the card's left edge without ever crossing behind sibling cards.
   */
  stationRails: Map<string, number>
}

const COL_GAP = 40
const RAIL_GUTTER = 28
const ROW_GAP = 72
const STATION_STEP_Y = 58
const CORNER_RADIUS = 12
const STACK_THRESHOLD = 4
const MAX_STATIONS_PER_RAIL = 10

const KIND_ORDER: Record<GraphNodeKind, number> = {
  network: 0,
  service: 1,
  town: 2,
  association: 3,
  other: 4,
}

/**
 * Computes a deterministic, zero-overlap Top-to-Bottom Metro Map layout:
 * - Row 0 (Top): Network central hub at (0, 0).
 * - Branching levels spread cleanly left-to-right under their parent.
 * - Leaf groups of 4+ siblings (e.g. 24 communes of an EPCI, or 8 mutualised services)
 *   stack vertically along crisp Metro Station Rails (max 10 stops per rail) so wide
 *   networks stay compact, legible, and free of any overlap or line crossings.
 */
export const computeMetroLayout = (
  nodes: MetroInputNode[],
  edges: GraphEdge[],
  anchorId: string
): MetroLayoutResult => {
  const positions = new Map<string, Point>()
  const stationRails = new Map<string, number>()

  if (nodes.length === 0) {
    return { positions, stationRails }
  }

  const byId = new Map(nodes.map((n) => [n.id, n]))
  const anchor = byId.get(anchorId)

  // Build spanning tree (first valid parent wins so every node has a deterministic tree slot).
  const childrenByParent = new Map<string, string[]>()
  const assignedParent = new Map<string, string>()

  for (const edge of edges) {
    if (edge.target === anchorId) continue
    if (!byId.has(edge.source) || !byId.has(edge.target)) continue
    if (assignedParent.has(edge.target)) continue
    assignedParent.set(edge.target, edge.source)
    const list = childrenByParent.get(edge.source) ?? []
    list.push(edge.target)
    childrenByParent.set(edge.source, list)
  }

  for (const node of nodes) {
    if (node.id === anchorId) continue
    if (!assignedParent.has(node.id)) {
      assignedParent.set(node.id, anchorId)
      const list = childrenByParent.get(anchorId) ?? []
      list.push(node.id)
      childrenByParent.set(anchorId, list)
    }
  }

  // Sort every parent's children by kind then id for stable grouped transit lines.
  childrenByParent.forEach((kids) => {
    kids.sort((a, b) => {
      const na = byId.get(a)!
      const nb = byId.get(b)!
      return KIND_ORDER[na.kind] - KIND_ORDER[nb.kind] || a.localeCompare(b)
    })
  })

  // Helper: partition a parent's children into logical layout blocks:
  // - Branch nodes (nodes that themselves have children) are individual blocks.
  // - Leaf nodes of the same kind: if >= STACK_THRESHOLD, pack into vertical metro rails
  //   (chunks of MAX_STATIONS_PER_RAIL); otherwise each leaf is an individual horizontal block.
  type LayoutBlock =
    | { type: 'subtree'; id: string; width: number }
    | { type: 'rail'; ids: string[]; maxCardWidth: number; width: number }

  const blockCache = new Map<string, LayoutBlock[]>()
  const widthCache = new Map<string, number>()

  const getBlocks = (parentId: string, visited: Set<string>): LayoutBlock[] => {
    const cached = blockCache.get(parentId)
    if (cached) return cached

    const kids = (childrenByParent.get(parentId) ?? []).filter(
      (k) => !visited.has(k)
    )
    if (kids.length === 0) {
      blockCache.set(parentId, [])
      return []
    }

    const blocks: LayoutBlock[] = []
    const leavesByKind = new Map<GraphNodeKind, string[]>()

    for (const kidId of kids) {
      const kidHasChildren = (childrenByParent.get(kidId) ?? []).some(
        (gk) => !visited.has(gk)
      )
      if (kidHasChildren) {
        const w = measureWidth(kidId, new Set([...visited, kidId]))
        blocks.push({ type: 'subtree', id: kidId, width: w })
      } else {
        const kind = byId.get(kidId)?.kind ?? 'other'
        const list = leavesByKind.get(kind) ?? []
        list.push(kidId)
        leavesByKind.set(kind, list)
      }
    }

    // Order leaf kinds cleanly (services, towns, associations, others).
    const orderedKinds = [...leavesByKind.keys()].sort(
      (a, b) => KIND_ORDER[a] - KIND_ORDER[b]
    )
    const totalLeaves = orderedKinds.reduce(
      (sum, kind) => sum + leavesByKind.get(kind)!.length,
      0
    )
    // Decide vertical rail stacking based on the parent's total leaf count so changing
    // a single leaf's type never causes the whole row to jump between vertical and horizontal.
    const stackLeaves = totalLeaves >= STACK_THRESHOLD

    for (const kind of orderedKinds) {
      const leafIds = leavesByKind.get(kind)!
      if (stackLeaves) {
        for (let i = 0; i < leafIds.length; i += MAX_STATIONS_PER_RAIL) {
          const chunk = leafIds.slice(i, i + MAX_STATIONS_PER_RAIL)
          const maxCardWidth = Math.max(
            ...chunk.map((id) => byId.get(id)?.width ?? 180)
          )
          blocks.push({
            type: 'rail',
            ids: chunk,
            maxCardWidth,
            width: RAIL_GUTTER + maxCardWidth,
          })
        }
      } else {
        for (const leafId of leafIds) {
          const w = byId.get(leafId)?.width ?? 180
          blocks.push({ type: 'subtree', id: leafId, width: w })
        }
      }
    }

    blockCache.set(parentId, blocks)
    return blocks
  }

  const measureWidth = (id: string, visited: Set<string>): number => {
    const cached = widthCache.get(id)
    if (cached !== undefined) return cached
    const node = byId.get(id)
    const ownWidth = node?.width ?? 180
    const blocks = getBlocks(id, visited)
    if (blocks.length === 0) {
      widthCache.set(id, ownWidth)
      return ownWidth
    }
    const childrenWidth =
      blocks.reduce((sum, b) => sum + b.width, 0) +
      Math.max(0, blocks.length - 1) * COL_GAP
    const total = Math.max(ownWidth, childrenWidth)
    widthCache.set(id, total)
    return total
  }

  const totalRootWidth = measureWidth(anchorId, new Set([anchorId]))

  const placeSubtree = (
    id: string,
    leftX: number,
    centerY: number,
    visited: Set<string>
  ) => {
    const node = byId.get(id)
    const ownHeight = node?.height ?? 46
    const subtreeW = widthCache.get(id) ?? node?.width ?? 180
    const centerX = leftX + subtreeW / 2
    positions.set(id, { x: centerX, y: centerY })

    const blocks = getBlocks(id, visited)
    if (blocks.length === 0) return

    const blocksTotalWidth =
      blocks.reduce((sum, b) => sum + b.width, 0) +
      Math.max(0, blocks.length - 1) * COL_GAP
    let cursorX = centerX - blocksTotalWidth / 2
    const childRowTopY = centerY + ownHeight / 2 + ROW_GAP

    for (const block of blocks) {
      if (block.type === 'subtree') {
        const kid = byId.get(block.id)
        const kidH = kid?.height ?? 46
        const nextVisited = new Set(visited)
        nextVisited.add(block.id)
        placeSubtree(block.id, cursorX, childRowTopY + kidH / 2, nextVisited)
      } else {
        const railX = cursorX + 6
        const cardCenterX = cursorX + RAIL_GUTTER + block.maxCardWidth / 2
        block.ids.forEach((leafId, index) => {
          const leaf = byId.get(leafId)
          const leafH = leaf?.height ?? 46
          const leafY = childRowTopY + leafH / 2 + index * STATION_STEP_Y
          positions.set(leafId, { x: cardCenterX, y: leafY })
          stationRails.set(leafId, railX)
        })
      }
      cursorX += block.width + COL_GAP
    }
  }

  const anchorH = anchor?.height ?? 56
  placeSubtree(anchorId, -totalRootWidth / 2, anchorH / 2, new Set([anchorId]))

  // Shift everything so anchor sits cleanly at (0, 0).
  const anchorPos = positions.get(anchorId) ?? { x: 0, y: 0 }
  if (anchorPos.x !== 0 || anchorPos.y !== 0) {
    positions.forEach((pt, id) => {
      positions.set(id, { x: pt.x - anchorPos.x, y: pt.y - anchorPos.y })
    })
    stationRails.forEach((railX, id) => {
      stationRails.set(id, railX - anchorPos.x)
    })
  }

  return { positions, stationRails }
}

/**
 * Builds an orthogonal Top-to-Bottom Metro Transit SVG path with smooth rounded corners.
 * - Standard child: exits bottom of parent → horizontal gutter → enters top of child.
 * - Vertical station rail child (`railX` set): exits bottom of parent → horizontal gutter →
 *   runs down `railX` in the empty left gutter → turns 90° right into left edge of station card.
 */
export const buildMetroEdgePath = (
  source: Point,
  target: Point,
  sourceSize: Size,
  targetSize: Size,
  railX?: number
): {
  d: string
  start: Point
  end: Point
  middle: Point
} => {
  const startX = source.x
  const startY = source.y + sourceSize.height / 2

  if (railX !== undefined) {
    const endX = target.x - targetSize.width / 2
    const endY = target.y
    const busY = Math.min(startY + ROW_GAP * 0.45, endY - 16)
    const dx1 = railX - startX
    const dy1 = busY - startY
    const dy2 = endY - busY
    const dx2 = endX - railX

    // When rail is directly below source, drop straight down then turn right.
    if (Math.abs(dx1) < 2) {
      const r = Math.min(
        CORNER_RADIUS,
        Math.abs(endY - startY) / 2,
        Math.abs(dx2) / 2
      )
      const signX = dx2 >= 0 ? 1 : -1
      const d = [
        `M${startX},${startY}`,
        `L${startX},${endY - r}`,
        `Q${startX},${endY} ${startX + signX * r},${endY}`,
        `L${endX},${endY}`,
      ].join(' ')
      return {
        d,
        start: { x: startX, y: startY },
        end: { x: endX, y: endY },
        middle: { x: startX, y: (startY + endY) / 2 },
      }
    }

    const r1 = Math.min(CORNER_RADIUS, Math.abs(dx1) / 2, Math.abs(dy1) / 2)
    const r2 = Math.min(
      CORNER_RADIUS,
      Math.abs(dx1) / 2,
      Math.abs(dy2) / 2,
      Math.abs(dx2) / 2
    )
    const signX1 = dx1 >= 0 ? 1 : -1
    const signX2 = dx2 >= 0 ? 1 : -1

    const d = [
      `M${startX},${startY}`,
      `L${startX},${busY - r1}`,
      `Q${startX},${busY} ${startX + signX1 * r1},${busY}`,
      `L${railX - signX1 * r2},${busY}`,
      `Q${railX},${busY} ${railX},${busY + r2}`,
      `L${railX},${endY - r2}`,
      `Q${railX},${endY} ${railX + signX2 * r2},${endY}`,
      `L${endX},${endY}`,
    ].join(' ')

    return {
      d,
      start: { x: startX, y: startY },
      end: { x: endX, y: endY },
      middle: { x: railX, y: (busY + endY) / 2 },
    }
  }

  // Standard Top-to-Bottom orthogonal track.
  const endX = target.x
  const endY = target.y - targetSize.height / 2
  const dx = endX - startX
  const dy = endY - startY

  if (Math.abs(dx) < 1) {
    return {
      d: `M${startX},${startY}L${endX},${endY}`,
      start: { x: startX, y: startY },
      end: { x: endX, y: endY },
      middle: { x: startX, y: (startY + endY) / 2 },
    }
  }

  if (dy < 16) {
    const midX = (startX + endX) / 2
    const midY = (startY + endY) / 2
    return {
      d: `M${startX},${startY}C${startX},${midY} ${endX},${midY} ${endX},${endY}`,
      start: { x: startX, y: startY },
      end: { x: endX, y: endY },
      middle: { x: midX, y: midY },
    }
  }

  const midY = startY + dy * 0.5
  const r = Math.min(CORNER_RADIUS, Math.abs(dx) / 2, Math.abs(dy) / 4)
  const signX = dx >= 0 ? 1 : -1

  const d = [
    `M${startX},${startY}`,
    `L${startX},${midY - r}`,
    `Q${startX},${midY} ${startX + signX * r},${midY}`,
    `L${endX - signX * r},${midY}`,
    `Q${endX},${midY} ${endX},${midY + r}`,
    `L${endX},${endY}`,
  ].join(' ')

  return {
    d,
    start: { x: startX, y: startY },
    end: { x: endX, y: endY },
    middle: { x: (startX + endX) / 2, y: midY },
  }
}
