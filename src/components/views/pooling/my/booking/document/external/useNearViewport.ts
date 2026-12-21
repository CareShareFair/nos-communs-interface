import { type RefObject, useEffect, useState } from 'react'

/**
 * Whether an element is within about one screen of its scroll container's viewport. Without
 * IntersectionObserver (old browsers, jsdom) everything counts as near.
 */
export const useNearViewport = (
  ref: RefObject<Element | null>,
  root: Element | null = null
) => {
  const [near, setNear] = useState(
    () => typeof IntersectionObserver === 'undefined'
  )

  useEffect(() => {
    const element = ref.current
    if (!element || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry) setNear(entry.isIntersecting)
      },
      // One viewport height above and below: the next page is drawn before it shows.
      { root, rootMargin: '100% 0px' }
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, root])

  return near
}
