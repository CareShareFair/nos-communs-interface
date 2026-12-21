import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react'

/** Hold this long before the repeat starts. */
export const HOLD_REPEAT_DELAY_MS = 400
/** Then one step per interval (10 steps/s). */
export const HOLD_REPEAT_INTERVAL_MS = 100
/** Every so often of continuous hold, the step doubles: 1, 2, 4, 8… */
export const HOLD_SPEED_UP_EVERY_MS = 5000

/** The step after holding `elapsedMs`: ×2 every `HOLD_SPEED_UP_EVERY_MS`. */
export const holdStepAmount = (elapsedMs: number): number =>
  2 ** Math.floor(Math.max(0, elapsedMs) / HOLD_SPEED_UP_EVERY_MS)

export type HoldRepeatOptions = {
  /**
   * One step of `amount` units (always positive: the button knows its
   * direction). Clamp to the bound and return false once it is reached: the
   * repeat stops.
   */
  onStep: (amount: number) => boolean | void
  disabled?: boolean
}

const isActivationKey = (key: string) => key === 'Enter' || key === ' '

/** No text selection nor callout menu on a long touch press. */
const holdStyle: CSSProperties = {
  userSelect: 'none',
  WebkitUserSelect: 'none',
  WebkitTouchCallout: 'none',
  touchAction: 'manipulation',
}

/**
 * Press-and-hold for a stepper button (COM-247): one step on press, then
 * after `HOLD_REPEAT_DELAY_MS` one step every `HOLD_REPEAT_INTERVAL_MS`,
 * the step doubling every `HOLD_SPEED_UP_EVERY_MS` of hold (the tick rate
 * stays the same). Pointer (mouse, touch, pen) and keyboard (Enter, Space);
 * stops on release, leave, cancel, blur, unmount, when `disabled` turns true
 * or when `onStep` returns false. A click without a press (a screen reader's
 * virtual click) makes one step. Spread the returned props on the button.
 */
export function useHoldRepeat({ onStep, disabled = false }: HoldRepeatOptions) {
  // The latest options: the repeat reads the current value through them.
  const options = useRef({ onStep, disabled })
  useLayoutEffect(() => {
    options.current = { onStep, disabled }
  })

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const startedAt = useRef(0)
  const pressing = useRef(false)
  // The click that ends a press (pointer up, Space key up) is no extra step.
  const swallowClick = useRef(false)

  const stopRepeat = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }, [])

  const step = useCallback((): boolean => {
    const { onStep: run, disabled: off } = options.current
    if (off) return false
    return run(holdStepAmount(Date.now() - startedAt.current)) !== false
  }, [])

  const release = useCallback(() => {
    stopRepeat()
    if (!pressing.current) return
    pressing.current = false
    setTimeout(() => {
      swallowClick.current = false
    }, 0)
  }, [stopRepeat])

  const press = useCallback(() => {
    // A new press restarts: a release may be missed (e.g. on a button
    // disabled at its bound, which gets no pointer events).
    stopRepeat()
    if (options.current.disabled) return
    pressing.current = true
    swallowClick.current = true
    startedAt.current = Date.now()
    if (!step()) return
    const tick = () => {
      timer.current = step() ? setTimeout(tick, HOLD_REPEAT_INTERVAL_MS) : null
    }
    timer.current = setTimeout(tick, HOLD_REPEAT_DELAY_MS)
  }, [step, stopRepeat])

  useEffect(() => stopRepeat, [stopRepeat])

  return useMemo(
    () => ({
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        // Main button only (touch and pen report 0 too).
        if (event.button > 0) return
        press()
      },
      onPointerUp: release,
      onPointerLeave: release,
      onPointerCancel: release,
      onBlur: release,
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (!isActivationKey(event.key)) return
        // The hold repeats, not the key: no click per auto-repeated key.
        event.preventDefault()
        if (!event.repeat) press()
      },
      onKeyUp: (event: KeyboardEvent<HTMLElement>) => {
        if (isActivationKey(event.key)) release()
      },
      onClick: () => {
        if (swallowClick.current) return
        startedAt.current = Date.now()
        step()
      },
      onContextMenu: (event: MouseEvent<HTMLElement>) => event.preventDefault(),
      style: holdStyle,
    }),
    [press, release, step]
  )
}
