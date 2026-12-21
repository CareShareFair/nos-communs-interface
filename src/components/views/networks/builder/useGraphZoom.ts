import * as d3 from 'd3'
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react'

import type { PlacedRect } from './networkGraphUtils'

export type ZoomTransform = { x: number; y: number; k: number }

/**
 * d3-zoom on the graph container, exposed as one transform for the caller to apply to a
 * single layer. Nodes (`[data-graph-node]`) opt out so they can be dragged and clicked.
 * `getRects` returns the node rectangles in graph coordinates, used to frame them.
 */
export const useGraphZoom = (
  containerRef: RefObject<HTMLDivElement | null>,
  getRects: () => PlacedRect[]
) => {
  const transformRef = useRef<ZoomTransform>({ x: 0, y: 0, k: 1 })
  const zoomRef = useRef<d3.ZoomBehavior<HTMLDivElement, unknown> | null>(null)
  const userMovedRef = useRef(false)
  const getRectsRef = useRef(getRects)
  getRectsRef.current = getRects
  const [transform, setTransform] = useState<ZoomTransform>(
    transformRef.current
  )

  const fit = useCallback(() => {
    const container = containerRef.current
    const zoom = zoomRef.current
    const list = getRectsRef.current()
    if (!container || !zoom || list.length === 0) return
    const { width, height } = container.getBoundingClientRect()
    if (width === 0 || height === 0) return

    const minX = d3.min(list, (n) => n.x - n.width / 2) ?? 0
    const maxX = d3.max(list, (n) => n.x + n.width / 2) ?? 0
    const minY = d3.min(list, (n) => n.y - n.height / 2) ?? 0
    const maxY = d3.max(list, (n) => n.y + n.height / 2) ?? 0
    const margin = 48
    const k = Math.max(
      0.2,
      Math.min(
        1,
        width / (maxX - minX + margin * 2),
        height / (maxY - minY + margin * 2)
      )
    )
    const next = d3.zoomIdentity
      .translate(
        width / 2 - k * ((minX + maxX) / 2),
        height / 2 - k * ((minY + maxY) / 2)
      )
      .scale(k)
    d3.select(container).call(zoom.transform, next)
  }, [containerRef])

  // Zoom & pan on the container; nodes opt out so they can be dragged and clicked.
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const zoom = d3
      .zoom<HTMLDivElement, unknown>()
      .scaleExtent([0.15, 2.5])
      .filter((event: Event & { button?: number; ctrlKey?: boolean }) => {
        const target = event.target as Element | null
        if (target?.closest('[data-graph-node]')) return false
        return (!event.ctrlKey || event.type === 'wheel') && !event.button
      })
      .on('zoom', (event: d3.D3ZoomEvent<HTMLDivElement, unknown>) => {
        const { x, y, k } = event.transform
        // A sourceEvent means the user zoomed or panned (not a programmatic fit).
        if (event.sourceEvent) userMovedRef.current = true
        transformRef.current = { x, y, k }
        setTransform({ x, y, k })
      })
    zoomRef.current = zoom
    const selection = d3.select(container).call(zoom)
    // A double click on the background should not zoom (nodes navigate on click).
    selection.on('dblclick.zoom', null)
    return () => {
      selection.on('.zoom', null)
      zoomRef.current = null
    }
  }, [containerRef])

  // Keep the graph framed when its box changes size, until the user takes over the view.
  useEffect(() => {
    const container = containerRef.current
    if (!container || typeof ResizeObserver === 'undefined') return
    let lastWidth = container.getBoundingClientRect().width
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width
      if (Math.abs(width - lastWidth) < 1) return
      lastWidth = width
      if (!userMovedRef.current) fit()
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [containerRef, fit])

  const zoomBy = useCallback(
    (factor: number) => {
      const container = containerRef.current
      const zoom = zoomRef.current
      if (!container || !zoom) return
      d3.select(container).call(zoom.scaleBy, factor)
    },
    [containerRef]
  )

  return { transform, transformRef, fit, zoomBy }
}
