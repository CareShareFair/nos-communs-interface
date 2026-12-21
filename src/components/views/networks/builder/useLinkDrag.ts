import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

import {
  type LinkableCircle,
  type LinkResolution,
  resolveLink,
} from './graphLinking'
import type { Point } from './networkGraphUtils'

/** Attribute carrying the community id on graph nodes (CommunityGraphNode), read to find the drop target. */
export const NODE_ID_ATTRIBUTE = 'data-node-id'

export type LinkDrag = {
  sourceId: string
  /** Pointer position, in graph coordinates. */
  pointer: Point
  /** Community under the pointer, if any (never the network). */
  targetId: string | null
  /** Direction the link would take if dropped now; null without a target. */
  resolution: LinkResolution | null
}

type Args = {
  circles: LinkableCircle[]
  toGraphPoint: (clientX: number, clientY: number) => Point
  onDrop: (link: { parentId: string; childId: string }) => void
}

const targetAt = (clientX: number, clientY: number) =>
  document
    .elementFromPoint(clientX, clientY)
    ?.closest(`[${NODE_ID_ATTRIBUTE}]`)
    ?.getAttribute(NODE_ID_ATTRIBUTE) ?? null

/**
 * Drawing a parent/child link: press a node's handle, drag onto another community, release.
 * The direction is guessed on the fly (see resolveLink) so the preview tells which one
 * becomes the parent. Escape cancels.
 */
export const useLinkDrag = ({ circles, toGraphPoint, onDrop }: Args) => {
  const [drag, setDrag] = useState<LinkDrag | null>(null)
  const latest = useRef({ circles, toGraphPoint, onDrop })
  latest.current = { circles, toGraphPoint, onDrop }
  const cleanupRef = useRef<(() => void) | null>(null)

  useEffect(() => () => cleanupRef.current?.(), [])

  const startLink = useCallback(
    (sourceId: string, event: ReactPointerEvent<HTMLElement>) => {
      if (event.button !== 0) return
      // The handle sits on the node: keep the node drag and the canvas pan out of it.
      event.stopPropagation()
      event.preventDefault()

      const update = (clientX: number, clientY: number) => {
        const { circles: list, toGraphPoint: toGraph } = latest.current
        const hovered = targetAt(clientX, clientY)
        const targetId =
          hovered && hovered !== sourceId && list.some((c) => c.id === hovered)
            ? hovered
            : null
        setDrag({
          sourceId,
          pointer: toGraph(clientX, clientY),
          targetId,
          resolution: targetId ? resolveLink(sourceId, targetId, list) : null,
        })
      }

      const stop = () => {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        window.removeEventListener('pointercancel', cancel)
        window.removeEventListener('keydown', onKey)
        cleanupRef.current = null
      }
      const cancel = () => {
        stop()
        setDrag(null)
      }
      const onMove = (moveEvent: PointerEvent) =>
        update(moveEvent.clientX, moveEvent.clientY)
      const onUp = (upEvent: PointerEvent) => {
        stop()
        setDrag(null)
        const hovered = targetAt(upEvent.clientX, upEvent.clientY)
        const { circles: list } = latest.current
        if (!hovered || !list.some((c) => c.id === hovered)) return
        const resolution = resolveLink(sourceId, hovered, list)
        if (resolution.ok) latest.current.onDrop(resolution)
      }
      const onKey = (keyEvent: KeyboardEvent) => {
        if (keyEvent.key === 'Escape') cancel()
      }

      cleanupRef.current?.()
      cleanupRef.current = stop
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', cancel)
      window.addEventListener('keydown', onKey)
      update(event.clientX, event.clientY)
    },
    []
  )

  return { drag, startLink }
}
