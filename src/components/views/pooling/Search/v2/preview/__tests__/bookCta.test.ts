import { describe, expect, it } from 'vitest'

import { materialPageCtaLabel, previewCtaLabel } from '../bookCta'
import type { PreviewCta } from '../previewUtils'

const t = (key: string, options?: Record<string, unknown>) =>
  options?.name ? `${key}(${options.name})` : key

describe('booking action wording (COM-285)', () => {
  it.each<[PreviewCta, string | null]>([
    [{ kind: 'book' }, 'pooling.search.v2.preview.cta.book'],
    [
      { kind: 'bookFor', circleName: 'Lyon Vélo Club' },
      'pooling.search.v2.preview.cta.bookFor(Lyon Vélo Club)',
    ],
    [{ kind: 'bookCoManaged' }, 'pooling.search.v2.preview.cta.bookCoManaged'],
    [{ kind: 'manage' }, 'pooling.search.v2.preview.cta.manage'],
    [{ kind: 'none' }, null],
  ])('labels the preview action %j', (cta, label) => {
    expect(previewCtaLabel(cta, t)).toBe(label)
  })

  it.each<[PreviewCta, string]>([
    [{ kind: 'book' }, 'pooling.search.v2.preview.cta.book'],
    [
      { kind: 'bookFor', circleName: 'Lyon Vélo Club' },
      'pooling.search.v2.preview.cta.bookFor(Lyon Vélo Club)',
    ],
    [{ kind: 'bookCoManaged' }, 'pooling.search.v2.preview.cta.bookCoManaged'],
    // The page's button books: its owner manages from the button's menu.
    [{ kind: 'manage' }, 'pooling.search.v2.preview.cta.book'],
    [{ kind: 'none' }, 'pooling.search.v2.preview.cta.book'],
  ])('labels the page action %j with the same words', (cta, label) => {
    expect(materialPageCtaLabel(cta, t)).toBe(label)
  })
})
