import type { i18n as I18nInstance } from 'i18next'

type TranslationBundle = { productTour?: { progress?: string } }

/**
 * driver.js replaces {{current}} and {{total}} in this string (see driver.js drive()).
 * Read from the loaded resource bundle so i18n does not interpolate those placeholders.
 */
export function getDriverProgressTemplate(i18n: I18nInstance): string {
  const lng =
    (i18n.resolvedLanguage ?? i18n.language ?? 'fr').split('-')[0] ?? 'fr'
  const bundle = i18n.getResourceBundle(lng, 'translation') as
    | TranslationBundle
    | undefined
  const fromBundle = bundle?.productTour?.progress
  if (typeof fromBundle === 'string' && fromBundle.length > 0) {
    return fromBundle
  }
  return '{{current}} of {{total}}'
}
