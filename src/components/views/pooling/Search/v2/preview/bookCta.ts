import type { TFunction } from 'i18next'

import type { PreviewCta } from './previewUtils'

/**
 * Wording and look of the booking action, shared by the preview and the material page
 * (COM-285): "Réserver", with the same brand button on both sides.
 */

/** Label of the preview's main action; null when the context may not act. */
export const previewCtaLabel = (
  cta: PreviewCta,
  t: TFunction | ((key: string, options?: Record<string, unknown>) => string)
): string | null => {
  switch (cta.kind) {
    case 'manage':
      return t('pooling.search.v2.preview.cta.manage')
    case 'bookCoManaged':
      return t('pooling.search.v2.preview.cta.bookCoManaged')
    case 'bookFor':
      return t('pooling.search.v2.preview.cta.bookFor', {
        name: cta.circleName,
      })
    case 'book':
      return t('pooling.search.v2.preview.cta.book')
    default:
      return null
  }
}

/**
 * Label of the material page's booking button, from the same rules. The page's button always
 * *books* — its owner books their own material too, and manages it from the button's menu —
 * so "Gérer ce matériel" and "none" (the page already decided to show a button) read
 * "Réserver".
 */
export const materialPageCtaLabel = (
  cta: PreviewCta,
  t: Parameters<typeof previewCtaLabel>[1]
): string =>
  previewCtaLabel(
    cta.kind === 'bookFor' || cta.kind === 'bookCoManaged'
      ? cta
      : { kind: 'book' },
    t
  ) ?? ''

/** The brand ("yellow") pill of the preview's footer, reused on the page. */
export const BOOK_CTA_BUTTON_PROPS = {
  colorPalette: 'brand',
  rounded: 'full',
  borderWidth: '2px',
  borderColor: 'fg',
  bg: 'brand.solid',
  color: 'brand.contrast',
  fontWeight: 'bold',
  _hover: { bg: 'brand.emphasized' },
} as const
