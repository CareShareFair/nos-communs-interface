/**
 * Links between the articles list and the preview sheet. The back marks each article section
 * with `data-article-position` and the open one with `article--highlight`; the editor adds a
 * hover outline and a short pulse on screen (see the styles in PreviewSheet).
 */

const ARTICLE_SELECTOR = '[data-article-position]'
const HOVER_CLASS = 'article--hover'
const PULSE_CLASS = 'article--pulse'

/** The position of the article that holds this element, or null outside any article. */
export function articlePositionOf(element: Element | null): number | null {
  const section = element?.closest(ARTICLE_SELECTOR)
  if (!section) return null
  const position = Number(section.getAttribute('data-article-position'))
  return Number.isInteger(position) ? position : null
}

/** Outlines the hovered article of the sheet, and only that one. */
export function markHoveredArticle(doc: Document, position: number | null) {
  doc
    .querySelectorAll(`.${HOVER_CLASS}`)
    .forEach((element) => element.classList.remove(HOVER_CLASS))
  if (position === null) return
  doc
    .querySelector(`[data-article-position="${position}"]`)
    ?.classList.add(HOVER_CLASS)
}

/**
 * Pulses the highlighted article when it is not the one pulsed last, so the yellow zone draws
 * the eye when the author opens an article but not on every re-render while they type.
 * Returns the article to remember as pulsed.
 */
export function pulseNewHighlight(
  doc: Document,
  lastPulsed: number | null
): number | null {
  const highlighted = doc.querySelector('.article--highlight')
  const position = articlePositionOf(highlighted)
  if (highlighted === null || position === null) return lastPulsed
  if (position !== lastPulsed) highlighted.classList.add(PULSE_CLASS)
  return position
}
