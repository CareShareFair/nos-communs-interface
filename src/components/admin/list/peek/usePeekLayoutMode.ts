import { useBreakpointValue } from '@chakra-ui/react'
import { type RefObject, useLayoutEffect, useState } from 'react'

/** From this width of `<main>` on, the preview pushes the table instead of covering it. */
export const PEEK_PUSH_MIN_WIDTH = 1100
export const PEEK_WIDTH = 400

/**
 * - `push`: a 400 px column beside the table (`<main>` at least 1100 px wide);
 * - `overlay`: the same column over the table's right side, inside `<main>`;
 * - `sheet`: a modal sheet from the bottom, under the `md` breakpoint.
 *
 * `<main>` is measured, not the table's box: the column shrinks the latter, which must not
 * switch the mode back. Never a portal on wide screens: a drawer over the page would cover the
 * assistant panel that will sit beside `<main>`.
 */
export function usePeekLayoutMode(
  ref: RefObject<HTMLElement | null>
): 'push' | 'overlay' | 'sheet' {
  const [wide, setWide] = useState(false)
  const small = useBreakpointValue({ base: true, md: false }, { ssr: false })

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const main = element.closest('main') ?? element
    const measure = (width: number) => setWide(width >= PEEK_PUSH_MIN_WIDTH)
    measure(main.getBoundingClientRect().width)
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) measure(entry.contentRect.width)
    })
    observer.observe(main)
    return () => observer.disconnect()
  }, [ref])

  if (small) return 'sheet'
  return wide ? 'push' : 'overlay'
}
