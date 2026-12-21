import React, { useCallback, useEffect, useRef, useState } from 'react'

// Long enough that crossing the rail on the way to the content does not open it, short enough
// that aiming at it feels immediate.
const OPEN_DELAY = 80 // ms
/** How long the panel takes to unfold or fold back. */
export const PEEK_TRANSITION_MS = 150
// Grace period for an overshoot past the panel's edge, as in Notion.
const CLOSE_DELAY = 250 // ms
// A closing menu hands the focus back to its trigger, as a keyboard focus when Escape closed it:
// that return is not someone tabbing into the rail.
const FOCUS_RETURN_WINDOW = 300 // ms

/**
 * The collapsed rail's "peek": the panel unfolds over the content while the pointer or the
 * focus is inside it, and folds back shortly after both have left.
 *
 * The handlers go on a single element that contains the panel as it grows, so the pointer
 * never has to cross from one box to another to stay "inside". Events from portalled children
 * (the context switcher's menu, tooltips) bubble through the React tree, so reaching them does
 * not count as leaving.
 */
export const useSidebarPeek = (enabled: boolean) => {
  const [isPeeking, setIsPeeking] = useState(false)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // What the pending timer will do: the menu cancels a fold, never an unfold.
  const pendingRef = useRef<boolean | null>(null)
  const menuClosedAtRef = useRef(-Infinity)
  const areaRef = useRef<HTMLDivElement>(null)

  const clearTimer = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
    pendingRef.current = null
  }, [])

  const schedule = useCallback(
    (next: boolean, delay: number) => {
      clearTimer()
      pendingRef.current = next
      timeoutRef.current = setTimeout(() => {
        timeoutRef.current = null
        pendingRef.current = null
        setIsPeeking(next)
      }, delay)
    },
    [clearTimer]
  )

  // A keyboard user's focus inside the panel holds it open, whatever the pointer does.
  const holdsKeyboardFocus = useCallback(() => {
    const active = document.activeElement
    return Boolean(
      active &&
      areaRef.current?.contains(active) &&
      active.matches(':focus-visible')
    )
  }, [])

  const close = useCallback(() => {
    clearTimer()
    setIsPeeking(false)
  }, [clearTimer])

  // The panel stays above the page while it folds back, not only while it is open: dropping
  // under page-level sticky bars mid-transition would flash them across it.
  const [isFolding, setIsFolding] = useState(false)
  const wasPeeking = useRef(false)
  useEffect(() => {
    if (isPeeking) {
      wasPeeking.current = true
      setIsFolding(false)
      return
    }
    if (!wasPeeking.current) return
    wasPeeking.current = false
    setIsFolding(true)
    const handle = setTimeout(() => setIsFolding(false), PEEK_TRANSITION_MS)
    return () => clearTimeout(handle)
  }, [isPeeking])

  // Pinning the sidebar ends the peek; unmounting must not leave a timer behind.
  useEffect(() => {
    if (!enabled) close()
  }, [enabled, close])
  useEffect(() => clearTimer, [clearTimer])

  const onPointerEnter = useCallback(
    (event: React.PointerEvent) => {
      // A tap on a tablet would open the peek and then never send a "leave".
      if (!enabled || event.pointerType !== 'mouse') return
      if (isPeeking) clearTimer()
      else schedule(true, OPEN_DELAY)
    },
    [enabled, isPeeking, clearTimer, schedule]
  )

  const onPointerLeave = useCallback(
    (event: React.PointerEvent) => {
      if (!enabled || event.pointerType !== 'mouse') return
      // An open menu is part of the panel: leaving to reach it must not fold the panel under it.
      if (isMenuOpen) return
      if (isPeeking && !holdsKeyboardFocus()) schedule(false, CLOSE_DELAY)
      else if (!isPeeking) clearTimer()
    },
    [enabled, isMenuOpen, isPeeking, clearTimer, schedule, holdsKeyboardFocus]
  )

  const onFocusCapture = useCallback(
    (event: React.FocusEvent<HTMLElement>) => {
      // Only keyboard focus: a mouse click focuses too, and the pointer handlers own that case.
      if (!enabled || !event.target.matches(':focus-visible')) return
      if (Date.now() - menuClosedAtRef.current < FOCUS_RETURN_WINDOW) return
      clearTimer()
      setIsPeeking(true)
    },
    [enabled, clearTimer]
  )

  const onBlurCapture = useCallback(
    (event: React.FocusEvent<HTMLElement>) => {
      if (!enabled || isMenuOpen) return
      const next = event.relatedTarget as Node | null
      if (next && event.currentTarget.contains(next)) return
      // The pointer may still be on the panel; let it decide once it leaves.
      if (event.currentTarget.matches(':hover')) return
      schedule(false, CLOSE_DELAY)
    },
    [enabled, isMenuOpen, schedule]
  )

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      // An open menu takes its own Escape; the event still bubbles here through the React tree.
      if (isMenuOpen) return
      if (enabled && isPeeking && event.key === 'Escape') close()
    },
    [enabled, isMenuOpen, isPeeking, close]
  )

  const onMenuOpenChange = useCallback(
    (open: boolean) => {
      setIsMenuOpen(open)
      if (open) {
        // A fold in waiting is cancelled; an unfold in waiting goes ahead.
        if (pendingRef.current === false) clearTimer()
        return
      }
      menuClosedAtRef.current = Date.now()
      // The pointer may have left while the menu held the panel open: no leave is coming.
      if (!areaRef.current?.matches(':hover')) schedule(false, CLOSE_DELAY)
    },
    [clearTimer, schedule]
  )

  return {
    isPeeking: enabled && isPeeking,
    isRaised: enabled && (isPeeking || isFolding),
    close,
    onMenuOpenChange,
    peekProps: {
      ref: areaRef,
      onPointerEnter,
      onPointerLeave,
      onFocusCapture,
      onBlurCapture,
      onKeyDown,
    },
  }
}
