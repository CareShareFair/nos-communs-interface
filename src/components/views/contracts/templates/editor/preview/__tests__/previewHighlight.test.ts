import { describe, expect, it } from 'vitest'

import {
  articlePositionOf,
  markHoveredArticle,
  pulseNewHighlight,
} from '../previewHighlight'
import { withScreenStyles } from '../PreviewSheet'

const sheet = (highlighted: number | null) => {
  const doc = document.implementation.createHTMLDocument('sheet')
  doc.body.innerHTML = [0, 1, 2]
    .map(
      (position) =>
        `<section class="article${position === highlighted ? ' article--highlight' : ''}" data-article-position="${position}"><h2>Article ${position}</h2><p>Texte</p></section>`
    )
    .join('')
  return doc
}

const section = (doc: Document, position: number) =>
  doc.querySelector(`[data-article-position="${position}"]`)

describe('previewHighlight', () => {
  it('finds the article under the pointer, from any of its descendants', () => {
    const doc = sheet(null)
    expect(
      articlePositionOf(doc.querySelector('[data-article-position="1"] p'))
    ).toBe(1)
    expect(articlePositionOf(doc.body)).toBeNull()
    expect(articlePositionOf(null)).toBeNull()
  })

  it('outlines only the hovered article', () => {
    const doc = sheet(null)
    markHoveredArticle(doc, 2)
    expect(section(doc, 2)?.classList.contains('article--hover')).toBe(true)
    markHoveredArticle(doc, 0)
    expect(section(doc, 2)?.classList.contains('article--hover')).toBe(false)
    expect(section(doc, 0)?.classList.contains('article--hover')).toBe(true)
    markHoveredArticle(doc, null)
    expect(doc.querySelectorAll('.article--hover')).toHaveLength(0)
  })

  it('pulses the highlighted article once, when the author arrives on it', () => {
    const first = sheet(1)
    expect(pulseNewHighlight(first, null)).toBe(1)
    expect(section(first, 1)?.classList.contains('article--pulse')).toBe(true)

    // The same article re-rendered while typing: no new pulse.
    const retyped = sheet(1)
    expect(pulseNewHighlight(retyped, 1)).toBe(1)
    expect(retyped.querySelectorAll('.article--pulse')).toHaveLength(0)

    const next = sheet(2)
    expect(pulseNewHighlight(next, 1)).toBe(2)
    expect(section(next, 2)?.classList.contains('article--pulse')).toBe(true)
  })

  it('keeps the remembered article when the highlighted one is hidden by its condition', () => {
    expect(pulseNewHighlight(sheet(null), 1)).toBe(1)
  })

  it('styles hover and pulse on screen only, without motion for those who opt out', () => {
    const html = withScreenStyles('<html><head></head><body></body></html>')
    expect(html).toContain('.article--hover')
    expect(html).toContain('.article--pulse')
    expect(html).toContain('prefers-reduced-motion: no-preference')
  })
})
