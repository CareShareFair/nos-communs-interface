import { useLayoutEffect } from 'react'

import { bookingSuccessConfettiPreset } from '@/utils/confetti/bookingSuccessConfettiPreset'
import {
  fireViewportConfettiNearToastStack,
  type ViewportConfettiOptions,
} from '@/utils/confetti/viewportConfetti'

/**
 * Fires the booking success confetti once, near the toast stack, when the component mounts
 * (only business success). Bottom-right viewport: the card in the toast may have a width 0 /
 * be hidden at the first frame (form closing, Toastify transform, etc.), so the burst waits
 * two frames, with a timer as a fallback.
 */
export function useConfettiOnMount(
  enabled: boolean,
  preset: ViewportConfettiOptions = bookingSuccessConfettiPreset
): void {
  useLayoutEffect(() => {
    if (!enabled) return
    let fired = false
    const run = () => {
      if (fired) return
      fired = true
      fireViewportConfettiNearToastStack(preset)
    }

    let innerRaf = 0
    const outerRaf = requestAnimationFrame(() => {
      innerRaf = requestAnimationFrame(run)
    })
    const delayed = window.setTimeout(run, 120)

    return () => {
      cancelAnimationFrame(outerRaf)
      cancelAnimationFrame(innerRaf)
      window.clearTimeout(delayed)
    }
    // The preset is a module constant for every caller: it never changes after the mount.
  }, [enabled])
}
