import { type RefObject, useLayoutEffect, useState } from 'react'

import { MIN_COLUMNS_HEIGHT_PX, remainingHeight } from './preview/previewZoom'

/**
 * The height between an element's top and the bottom of the window, kept up to date on
 * resize: the editor's columns reach the bottom edge and scroll on their own (the view takes
 * back the page's bottom padding, see ContractTemplateEditorView). `ready` re-measures
 * once the element is actually rendered (after loading). `fits` tells whether the window is
 * tall enough for the columns without shrinking them below their minimum.
 */
export function useRemainingHeight(
  ref: RefObject<HTMLElement | null>,
  ready: boolean
): { height: number | null; fits: boolean } {
  const [height, setHeight] = useState<number | null>(null)
  const [fits, setFits] = useState(false)

  useLayoutEffect(() => {
    const measure = () => {
      const element = ref.current
      if (!element) return
      const top = element.getBoundingClientRect().top + window.scrollY
      setHeight(remainingHeight(window.innerHeight, top))
      setFits(window.innerHeight - top >= MIN_COLUMNS_HEIGHT_PX)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [ref, ready])

  return { height, fits }
}
