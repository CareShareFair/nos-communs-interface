import { useEffect } from 'react'

/**
 * Holds the page still while the editor's columns fill the window. The user space box is at
 * least a window tall under an 80px header, so the page itself could always scroll that far
 * and lift the columns off the bottom edge; the columns scroll on their own instead.
 */
export function useLockPageScroll(active: boolean) {
  useEffect(() => {
    if (!active) return
    const root = document.documentElement
    const previous = root.style.overflow
    window.scrollTo(0, 0)
    root.style.overflow = 'hidden'
    return () => {
      root.style.overflow = previous
    }
  }, [active])
}
