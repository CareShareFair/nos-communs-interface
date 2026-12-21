/** CSS pixel width of an A4 sheet at 96 dpi, the width the document's print CSS is designed for. */
export const A4_WIDTH_PX = 794
/** Height of one A4 page at that width: the sheet's minimum height. */
export const A4_HEIGHT_PX = 1123

/** The zoom levels of the full-screen preview. */
export const ZOOM_LEVELS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3] as const

/** The next zoom level up (1) or down (-1), snapping an in-between zoom (a fitted one). */
export function nextZoom(current: number, direction: 1 | -1): number {
  if (direction > 0) {
    return (
      ZOOM_LEVELS.find((level) => level > current + 0.001) ??
      ZOOM_LEVELS[ZOOM_LEVELS.length - 1]
    )
  }
  return (
    [...ZOOM_LEVELS].reverse().find((level) => level < current - 0.001) ??
    ZOOM_LEVELS[0]
  )
}

/** The zoom that fits a page (A4 by default) to a width (with a 24px margin each side), at most 200 %. */
export function fitZoom(
  availableWidth: number,
  pageWidth: number = A4_WIDTH_PX
): number {
  const fit = (availableWidth - 48) / pageWidth
  return Math.round(Math.min(2, Math.max(0.25, fit)) * 100) / 100
}

/** Height left between a workspace's top and the bottom of the window, with a floor. */
/** Below this, the editor's columns stop shrinking and the page scrolls instead. */
export const MIN_COLUMNS_HEIGHT_PX = 480

export function remainingHeight(
  windowHeight: number,
  top: number,
  min = MIN_COLUMNS_HEIGHT_PX
): number {
  return Math.max(min, Math.round(windowHeight - top))
}
