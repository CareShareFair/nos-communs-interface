import {
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import { computeMetroLayout } from './metroLayout'
import {
  type GraphEdge,
  type GraphNodeKind,
  type PlacedRect,
  type Point,
} from './networkGraphUtils'
import { useGraphZoom } from './useGraphZoom'

export type LayoutNode = {
  id: string
  width: number
  height: number
  parentIds: string[]
  kind?: GraphNodeKind
}

type Args = {
  nodes: LayoutNode[]
  edges: GraphEdge[]
  /** The network node: pinned at the origin (central metro hub). */
  anchorId: string
  containerRef: RefObject<HTMLDivElement | null>
  /** Kept for API compatibility; metro layout is deterministic and instant. */
  reducedMotion?: boolean
}

const DRAG_THRESHOLD = 4

/**
 * Deterministic Metro Map layout hook for the network graph.
 * Computes zero-overlap transit columns synchronously, supports smooth manual drag offsets
 * and viewport pan/zoom via {@link useGraphZoom}.
 */
export const useNetworkLayout = ({
  nodes,
  edges,
  anchorId,
  containerRef,
}: Args) => {
  const draggedRef = useRef(false)
  const [dragOverrides, setDragOverrides] = useState<Map<string, Point>>(
    () => new Map()
  )
  const [ready, setReady] = useState(false)

  const baseLayout = useMemo(
    () =>
      computeMetroLayout(
        nodes.map((n) => ({
          id: n.id,
          width: n.width,
          height: n.height,
          parentIds: n.parentIds,
          kind: n.kind ?? (n.id === anchorId ? 'network' : 'other'),
        })),
        edges,
        anchorId
      ),
    [nodes, edges, anchorId]
  )

  // Drop stale drag overrides for nodes that were removed.
  useEffect(() => {
    setDragOverrides((prev) => {
      if (prev.size === 0) return prev
      const validIds = new Set(nodes.map((n) => n.id))
      let changed = false
      const next = new Map<string, Point>()
      prev.forEach((pt, id) => {
        if (validIds.has(id)) next.set(id, pt)
        else changed = true
      })
      return changed ? next : prev
    })
  }, [nodes])

  const positions = useMemo(() => {
    if (dragOverrides.size === 0) return baseLayout.positions
    const merged = new Map(baseLayout.positions)
    dragOverrides.forEach((pt, id) => {
      if (merged.has(id)) merged.set(id, pt)
    })
    return merged
  }, [baseLayout.positions, dragOverrides])

  const rectsRef = useRef<PlacedRect[]>([])
  rectsRef.current = nodes.map((node) => {
    const pos = positions.get(node.id) ?? { x: 0, y: 0 }
    return {
      x: pos.x,
      y: pos.y,
      width: node.width,
      height: node.height,
    }
  })

  const { transform, transformRef, fit, zoomBy } = useGraphZoom(
    containerRef,
    () => rectsRef.current
  )

  const fittedOnceRef = useRef(false)
  useEffect(() => {
    if (nodes.length === 0) return
    if (!fittedOnceRef.current) {
      fittedOnceRef.current = true
      setReady(true)
      requestAnimationFrame(fit)
    }
  }, [nodes.length, fit])

  /** Viewport coordinates of a pointer → graph coordinates (inverts the zoom transform). */
  const toGraphPoint = useCallback(
    (clientX: number, clientY: number): Point => {
      const rect = containerRef.current?.getBoundingClientRect()
      const { x, y, k } = transformRef.current
      return {
        x: (clientX - (rect?.left ?? 0) - x) / k,
        y: (clientY - (rect?.top ?? 0) - y) / k,
      }
    },
    [containerRef, transformRef]
  )

  const positionsRef = useRef(positions)
  positionsRef.current = positions

  const startDrag = useCallback(
    (id: string, event: ReactPointerEvent<HTMLElement>) => {
      const currentPos = positionsRef.current.get(id)
      const container = containerRef.current
      if (!currentPos || !container || event.button !== 0) return
      draggedRef.current = false
      const startClient = { x: event.clientX, y: event.clientY }
      const start = toGraphPoint(event.clientX, event.clientY)
      const offset = { x: currentPos.x - start.x, y: currentPos.y - start.y }

      const onMove = (moveEvent: PointerEvent) => {
        if (
          !draggedRef.current &&
          Math.hypot(
            moveEvent.clientX - startClient.x,
            moveEvent.clientY - startClient.y
          ) < DRAG_THRESHOLD
        ) {
          return
        }
        draggedRef.current = true
        const point = toGraphPoint(moveEvent.clientX, moveEvent.clientY)
        const nextPos = { x: point.x + offset.x, y: point.y + offset.y }
        setDragOverrides((prev) => {
          const next = new Map(prev)
          next.set(id, nextPos)
          return next
        })
      }

      const onUp = () => {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        window.removeEventListener('pointercancel', onUp)
      }

      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onUp)
    },
    [containerRef, toGraphPoint]
  )

  /** True when the pointer sequence that ends with this click was a drag (then ignore the click). */
  const consumeDrag = useCallback(() => {
    const dragged = draggedRef.current
    draggedRef.current = false
    return dragged
  }, [])

  return {
    positions,
    stationRails: baseLayout.stationRails,
    transform,
    ready,
    startDrag,
    consumeDrag,
    toGraphPoint,
    fit,
    zoomBy,
  }
}
