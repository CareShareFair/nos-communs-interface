import { type RefObject, useEffect, useState } from 'react'

/**
 * CSS variable set on the parent of the sticky toolbar: where its bottom edge sits once it
 * sticks, so what else sticks or scrolls under it (facet column, focused rows) clears it.
 */
export const STICKY_BOTTOM_VAR = '--search-sticky-bottom'

/**
 * Whether a `position: sticky` element currently sticks: an invisible sentinel placed right
 * above it leaves the viewport band under its `top` offset (read from its computed style, so
 * the offset lives in one place: the element's own `top`). Also publishes the bottom edge of
 * the stuck element as {@link STICKY_BOTTOM_VAR} on its parent.
 */
export const useStuck = (
  sentinel: RefObject<HTMLElement | null>,
  sticky: RefObject<HTMLElement | null>
): boolean => {
  const [stuck, setStuck] = useState(false)

  useEffect(() => {
    const marker = sentinel.current
    const element = sticky.current
    if (!marker || !element) {
      return
    }
    const top = Math.round(parseFloat(getComputedStyle(element).top) || 0)
    const publish = () =>
      element.parentElement?.style.setProperty(
        STICKY_BOTTOM_VAR,
        `${top + element.offsetHeight}px`
      )
    publish()
    const resize =
      typeof ResizeObserver === 'function' ? new ResizeObserver(publish) : null
    resize?.observe(element)
    const intersection =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(
            ([entry]) =>
              setStuck(
                !entry.isIntersecting && entry.boundingClientRect.top < top
              ),
            { rootMargin: `${-top}px 0px 0px 0px`, threshold: 0 }
          )
        : null
    intersection?.observe(marker)

    return () => {
      resize?.disconnect()
      intersection?.disconnect()
    }
  }, [sentinel, sticky])

  return stuck
}
