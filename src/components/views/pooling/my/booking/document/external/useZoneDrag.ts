import type React from 'react'
import { type RefObject, useRef, useState } from 'react'

import { clampRect, type Rect, type ZoneId } from './signatureZonesUtils'

type DragMode = 'move' | 'resize'

type DragStart = {
  mode: DragMode
  pointerId: number
  clientX: number
  clientY: number
  rect: Rect
  width: number
  height: number
}

type Options = {
  id: ZoneId
  rect: Rect
  /** The zone element: its parent, the page overlay, is the 100 % reference. */
  boxRef: RefObject<HTMLElement | null>
  onMove: (id: ZoneId, x: number, y: number) => void
  onResizeTo: (id: ZoneId, w: number, h: number) => void
}

/** Same rule as the reducer's resize: grows from the top-left corner, up to the page edge. */
const previewRect = (start: DragStart, dx: number, dy: number): Rect =>
  start.mode === 'move'
    ? clampRect({ ...start.rect, x: start.rect.x + dx, y: start.rect.y + dy })
    : clampRect({
        ...start.rect,
        w: Math.min(start.rect.w + dx, 100 - start.rect.x),
        h: Math.min(start.rect.h + dy, 100 - start.rect.y),
      })

/**
 * Pointer-captured drag of a zone (move) or of its corner handle (resize). The zone follows
 * the pointer through a local draft; the state changes once, on release, so a drag is one
 * edit and one announcement.
 */
export const useZoneDrag = ({
  id,
  rect,
  boxRef,
  onMove,
  onResizeTo,
}: Options) => {
  const start = useRef<DragStart | null>(null)
  const [draft, setDraft] = useState<Rect | null>(null)

  const delta = (event: React.PointerEvent, from: DragStart) => ({
    dx: ((event.clientX - from.clientX) / from.width) * 100,
    dy: ((event.clientY - from.clientY) / from.height) * 100,
  })

  const begin =
    (mode: DragMode) => (event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return
      // The handle sits inside the zone: its drag is a resize, not a move too.
      event.stopPropagation()
      const overlay = boxRef.current?.parentElement?.getBoundingClientRect()
      if (!overlay || overlay.width <= 0 || overlay.height <= 0) return
      event.currentTarget.setPointerCapture?.(event.pointerId)
      boxRef.current?.focus()
      start.current = {
        mode,
        pointerId: event.pointerId,
        clientX: event.clientX,
        clientY: event.clientY,
        rect,
        width: overlay.width,
        height: overlay.height,
      }
    }

  const onPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const from = start.current
    if (!from || from.pointerId !== event.pointerId) return
    const { dx, dy } = delta(event, from)
    setDraft(previewRect(from, dx, dy))
  }

  const finish = (event: React.PointerEvent<HTMLElement>, commit: boolean) => {
    const from = start.current
    if (!from || from.pointerId !== event.pointerId) return
    start.current = null
    setDraft(null)
    const { dx, dy } = delta(event, from)
    if (!commit || (dx === 0 && dy === 0)) return
    if (from.mode === 'move') onMove(id, from.rect.x + dx, from.rect.y + dy)
    else onResizeTo(id, from.rect.w + dx, from.rect.h + dy)
  }

  return {
    draft,
    boxHandlers: {
      onPointerDown: begin('move'),
      onPointerMove,
      onPointerUp: (event: React.PointerEvent<HTMLElement>) =>
        finish(event, true),
      onPointerCancel: (event: React.PointerEvent<HTMLElement>) =>
        finish(event, false),
    },
    handleHandlers: { onPointerDown: begin('resize') },
  }
}
