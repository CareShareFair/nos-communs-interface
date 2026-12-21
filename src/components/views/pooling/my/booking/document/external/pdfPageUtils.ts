/** pdf.js measures pages in points (1/72 in), CSS in pixels (1/96 in): zoom 1 = real size. */
const PDF_TO_CSS_UNITS = 96 / 72

/** A4 in CSS pixels, the size a page takes until pdf.js gives its own. */
export const FALLBACK_PAGE_SIZE = { width: 794, height: 1123 }

/** Canvas ceilings (area and side), past which browsers refuse or crash on the bitmap. */
export const MAX_CANVAS_PIXELS = 2 ** 24
export const MAX_CANVAS_DIMENSION = 8192

export const cssViewportScale = (zoom: number) => zoom * PDF_TO_CSS_UNITS

/** Page (1-based) whose top is the last one above `offset`, given the tops of every page. */
export const pageAtOffset = (tops: readonly number[], offset: number) => {
  let page = 1
  tops.forEach((top, index) => {
    if (top <= offset) page = index + 1
  })
  return page
}
