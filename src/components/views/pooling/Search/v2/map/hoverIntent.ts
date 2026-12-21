import { SEAT_CLASS } from '@/components/molecules/Map/seats/seatElement'

import { PIN_CLASS } from './pinElements'

/**
 * When the hover card of the map (`MapHoverCard`) opens and folds back: a pointer resting on
 * a pin (or on the seat of a community) for `OPEN_DELAY`, or the keyboard focus on it, opens
 * it; leaving the marker and its card folds it, after a short grace that lets the pointer
 * cross from one to the other. Escape folds it from anywhere (WCAG 1.4.13, "dismissible"), and
 * it stays folded until the pointer or the focus moves to another marker. Touch has no hover:
 * a touch is ignored, the markers keep their own behaviour. Plain DOM listeners, delegated
 * on the map region: no listener per marker, no React render until a card actually opens.
 */

export const OPEN_DELAY = 400
/** Time to cross from a marker to its card (or back) before the card folds. */
export const CLOSE_GRACE = 150
/** Attribute of the card's element: the pointer over it keeps it open. */
export const CARD_ATTRIBUTE = 'data-map-hover-card'

/**
 * The markers that grow a card: the pins of the results and the seat of a single community
 * that can be picked (a button with its slug); a group of seats lists its communities instead.
 */
export const HOVERABLE_SELECTOR = `.${PIN_CLASS}[data-slug], button.${SEAT_CLASS}[data-slug]`

export type HoverKind = 'pin' | 'seat'

export type HoverTarget = {
  element: HTMLElement
  kind: HoverKind
  /** Opened by the pointer or by the keyboard focus: the latter frames the card. */
  via: 'pointer' | 'focus'
}

/** `instant`: fold without the morphing back (the map moves, the marker is gone). */
export type HoverChange = (
  target: HoverTarget | null,
  options: { instant: boolean }
) => void

export type HoverIntent = {
  /** Folds the card (`instant`: without animation) and forgets a pending opening. */
  close: (instant?: boolean) => void
  current: () => HoverTarget | null
  destroy: () => void
}

const kindOf = (element: HTMLElement): HoverKind =>
  element.classList.contains(PIN_CLASS) ? 'pin' : 'seat'

/** Whether the focus shows (a keyboard user): a focus restored after a click does not open. */
const focusVisible = (element: HTMLElement) => {
  try {
    return element.matches(':focus-visible')
  } catch {
    return true
  }
}

export const createHoverIntent = (
  root: HTMLElement,
  onChange: HoverChange,
  delay = OPEN_DELAY
): HoverIntent => {
  let current: HoverTarget | null = null
  let pending: { element: HTMLElement; timer: number } | null = null
  let closeTimer: number | null = null
  // Folded by Escape (or a press): not again until another marker is pointed at.
  let dismissed: HTMLElement | null = null

  const set = (next: HoverTarget | null, instant = false) => {
    if (next?.element === current?.element && next?.via === current?.via) {
      return
    }
    current = next
    onChange(next, { instant })
  }
  const cancelOpen = () => {
    if (pending) {
      window.clearTimeout(pending.timer)
      pending = null
    }
  }
  const cancelClose = () => {
    if (closeTimer !== null) {
      window.clearTimeout(closeTimer)
      closeTimer = null
    }
  }
  const close = (instant = false) => {
    cancelOpen()
    cancelClose()
    set(null, instant)
  }
  const scheduleClose = () => {
    if (!current || closeTimer !== null) {
      return
    }
    closeTimer = window.setTimeout(() => {
      closeTimer = null
      set(null)
    }, CLOSE_GRACE)
  }
  const open = (element: HTMLElement, via: HoverTarget['via']) => {
    if (element === dismissed || pending?.element === element) {
      return
    }
    cancelOpen()
    const timer = window.setTimeout(() => {
      pending = null
      cancelClose()
      if (element.isConnected) {
        set({ element, kind: kindOf(element), via })
      } else {
        set(null, true)
      }
    }, delay)
    pending = { element, timer }
  }

  const markerOf = (node: EventTarget | null): HTMLElement | 'card' | null => {
    if (!(node instanceof Element) || !root.contains(node)) {
      return null
    }
    if (node.closest(`[${CARD_ATTRIBUTE}]`)) {
      return 'card'
    }

    return node.closest<HTMLElement>(HOVERABLE_SELECTOR)
  }

  const onPointerOver = (event: PointerEvent) => {
    if (event.pointerType === 'touch') {
      return
    }
    const place = markerOf(event.target)
    if (place === 'card') {
      cancelClose()

      return
    }
    if (place !== dismissed) {
      dismissed = null
    }
    if (place && place === current?.element) {
      cancelOpen()
      cancelClose()

      return
    }
    // Another marker: the open card folds, the new one opens once the pointer rests.
    if (current?.via === 'pointer') {
      scheduleClose()
    }
    if (place) {
      open(place, 'pointer')
    } else if (pending) {
      cancelOpen()
    }
  }
  const onPointerLeave = (event: PointerEvent) => {
    if (event.pointerType === 'touch') {
      return
    }
    dismissed = null
    cancelOpen()
    if (current?.via === 'pointer') {
      scheduleClose()
    }
  }
  // A press on a marker does what it always did (the preview, a search): no card over it.
  const onPointerDown = (event: PointerEvent) => {
    const place = markerOf(event.target)
    if (place && place !== 'card') {
      dismissed = place
      close(true)
    }
  }
  const onFocusIn = (event: FocusEvent) => {
    const place = markerOf(event.target)
    if (!place || place === 'card') {
      return
    }
    if (place !== dismissed) {
      dismissed = null
    }
    if (focusVisible(place) && place !== current?.element) {
      open(place, 'focus')
    }
  }
  const onFocusOut = (event: FocusEvent) => {
    const place = markerOf(event.target)
    if (!place || place === 'card') {
      return
    }
    if (pending?.element === place) {
      cancelOpen()
    }
    if (current?.element === place && current.via === 'focus') {
      close()
    }
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || (!current && !pending)) {
      return
    }
    const shown = current !== null
    dismissed = current?.element ?? pending?.element ?? null
    close()
    // Escape folds the card only: a dialog or a popup behind it stays open.
    if (shown) {
      event.stopPropagation()
    }
  }

  root.addEventListener('pointerover', onPointerOver)
  root.addEventListener('pointerleave', onPointerLeave)
  root.addEventListener('pointerdown', onPointerDown)
  root.addEventListener('focusin', onFocusIn)
  root.addEventListener('focusout', onFocusOut)
  document.addEventListener('keydown', onKeyDown, true)

  return {
    close,
    current: () => current,
    destroy: () => {
      cancelOpen()
      cancelClose()
      root.removeEventListener('pointerover', onPointerOver)
      root.removeEventListener('pointerleave', onPointerLeave)
      root.removeEventListener('pointerdown', onPointerDown)
      root.removeEventListener('focusin', onFocusIn)
      root.removeEventListener('focusout', onFocusOut)
      document.removeEventListener('keydown', onKeyDown, true)
    },
  }
}
