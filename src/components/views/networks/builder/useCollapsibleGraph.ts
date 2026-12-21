import { useCallback, useMemo, useState } from 'react'

import type { BuilderCircle } from './builderCircles'
import { buildEdges } from './networkGraphUtils'

/**
 * Manages collapsible branch state for the network graph:
 * - Depth-1 nodes (direct children of the network) are always visible.
 * - Any node with children starts collapsed by default so large multi-level trees
 *   (e.g. a Region with 5 departments, 71 EPCIs and 1,228 communes) render cleanly
 *   with just the top-level nodes until the user clicks to expand a branch.
 */
export const useCollapsibleGraph = (
  networkId: string,
  circles: BuilderCircle[]
) => {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set())

  const allEdges = useMemo(
    () => buildEdges(networkId, circles),
    [networkId, circles]
  )

  const { childrenByParent, directChildCount, totalDescendantCount } =
    useMemo(() => {
      const childrenMap = new Map<string, string[]>()
      for (const edge of allEdges) {
        const list = childrenMap.get(edge.source) ?? []
        list.push(edge.target)
        childrenMap.set(edge.source, list)
      }

      const directCounts = new Map<string, number>()
      childrenMap.forEach((kids, parentId) => {
        directCounts.set(parentId, kids.length)
      })

      const totalCounts = new Map<string, number>()
      const countDescendants = (id: string, visited: Set<string>): number => {
        const cached = totalCounts.get(id)
        if (cached !== undefined) return cached
        if (visited.has(id)) return 0
        visited.add(id)
        const kids = childrenMap.get(id) ?? []
        let total = 0
        for (const kid of kids) {
          total += 1 + countDescendants(kid, visited)
        }
        totalCounts.set(id, total)
        return total
      }

      childrenMap.forEach((_kids, parentId) => {
        countDescendants(parentId, new Set())
      })

      return {
        childrenByParent: childrenMap,
        directChildCount: directCounts,
        totalDescendantCount: totalCounts,
      }
    }, [allEdges])

  const visibleCircles = useMemo(() => {
    const visibleIds = new Set<string>()
    const queue = [...(childrenByParent.get(networkId) ?? [])]
    while (queue.length > 0) {
      const id = queue.shift()!
      if (visibleIds.has(id)) continue
      visibleIds.add(id)
      if (expandedIds.has(id)) {
        const kids = childrenByParent.get(id)
        if (kids) queue.push(...kids)
      }
    }
    return circles.filter((c) => visibleIds.has(c.id))
  }, [circles, childrenByParent, networkId, expandedIds])

  const visibleEdges = useMemo(
    () => buildEdges(networkId, visibleCircles),
    [networkId, visibleCircles]
  )

  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }, [])

  const isExpanded = useCallback(
    (id: string) => expandedIds.has(id),
    [expandedIds]
  )

  const getBranchStats = useCallback(
    (id: string) => ({
      directCount: directChildCount.get(id) ?? 0,
      totalCount: totalDescendantCount.get(id) ?? 0,
    }),
    [directChildCount, totalDescendantCount]
  )

  return {
    visibleCircles,
    visibleEdges,
    toggleExpand,
    isExpanded,
    getBranchStats,
  }
}

