import {
  type PointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

import { dayIndex, weekStart } from './planningLayout'
import { extendRange, initialRange, type PlanningRange } from './planningRange'

/**
 * Moves along the planning's days: drag, wheel, arrows or keys. The laid out range grows on its
 * own as the view nears one of its ends, so a drag never comes to a stop; the range to fetch
 * only follows once the drag is over and the view settles, so loading never gets in the way.
 */
export function usePlanningScroll(dayWidth: number, labelWidth: number) {
  const scroller = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; left: number; pointerId: number } | null>(
    null
  )
  const [dragging, setDragging] = useState(false)
  const [range, setRange] = useState<PlanningRange>(() =>
    initialRange(new Date())
  )
  const [fetched, setFetched] = useState(range)
  const [visible, setVisible] = useState({ first: 0, count: 0 })
  // Where the view goes once the next layout is done: a column to show first, or a number of
  // days to move by when columns were added or dropped on the left.
  const pending = useRef<{ to?: number; shift?: number } | null>({
    to: dayIndex(range.start, weekStart(new Date())),
  })

  useLayoutEffect(() => {
    const el = scroller.current
    const next = pending.current
    if (!el || !next) return
    pending.current = null
    if (next.to !== undefined) el.scrollLeft = next.to * dayWidth
    if (next.shift) {
      el.scrollLeft += next.shift * dayWidth
      if (drag.current) drag.current.left += next.shift * dayWidth
    }
  }, [range, dayWidth])

  // Fetch what is laid out once the view has settled.
  useEffect(() => {
    if (dragging) return
    const id = setTimeout(() => setFetched(range), 300)
    return () => clearTimeout(id)
  }, [range, dragging])

  const onScroll = useCallback(() => {
    const el = scroller.current
    if (!el) return
    const first = Math.floor(el.scrollLeft / dayWidth)
    const count = Math.max(
      1,
      Math.floor((el.clientWidth - labelWidth) / dayWidth)
    )
    setVisible((current) =>
      current.first === first && current.count === count
        ? current
        : { first, count }
    )
    if (pending.current) return
    const next = extendRange(range, first, count)
    if (next) {
      pending.current = { shift: next.shift }
      setRange(next.range)
    }
  }, [range, dayWidth, labelWidth])

  // The view's first days are known once it is laid out, and again on each resize.
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    onScroll()
    const observer = new ResizeObserver(() => onScroll())
    observer.observe(el)
    return () => observer.disconnect()
  }, [onScroll])

  /** Keeps the same first day when the zoom changes. */
  const keepFirstDay = useCallback(() => {
    pending.current = { to: visible.first }
  }, [visible.first])

  const goToday = useCallback(() => {
    const next = initialRange(new Date())
    pending.current = { to: dayIndex(next.start, weekStart(new Date())) }
    setRange(next)
  }, [])

  const scrollByWeeks = useCallback(
    (weeks: number) =>
      scroller.current?.scrollBy({
        left: weeks * 7 * dayWidth,
        behavior: 'smooth',
      }),
    [dayWidth]
  )

  const pointerHandlers = {
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 || !scroller.current) return
      drag.current = {
        x: event.clientX,
        left: scroller.current.scrollLeft,
        pointerId: event.pointerId,
      }
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      const el = scroller.current
      if (!drag.current || !el) return
      const dx = event.clientX - drag.current.x
      if (!dragging) {
        if (Math.abs(dx) < 4) return
        // Captured only once it is a drag: a plain click still reaches the bar under it.
        el.setPointerCapture(drag.current.pointerId)
        setDragging(true)
      }
      el.scrollLeft = drag.current.left - dx
    },
    onPointerUp: (event: PointerEvent<HTMLDivElement>) => {
      const el = scroller.current
      if (el?.hasPointerCapture(event.pointerId)) {
        el.releasePointerCapture(event.pointerId)
      }
      drag.current = null
      // Let the click that ends a drag through before saying it was one.
      setTimeout(() => setDragging(false))
    },
    onPointerCancel: () => {
      drag.current = null
      setDragging(false)
    },
  }

  return {
    scroller,
    range,
    fetched,
    visible,
    dragging,
    onScroll,
    pointerHandlers,
    keepFirstDay,
    goToday,
    scrollByWeeks,
  }
}
