const DOCUMENSO_SUPPORTED_LANGS = [
  'en',
  'fr',
  'de',
  'es',
  'it',
  'nl',
  'pl',
  'pt-BR',
  'ja',
  'ko',
  'zh',
] as const

/**
 * Maps app locale to a Documenso-supported language code for the signing iframe.
 */
export function resolveDocumensoLanguage(locale: string | undefined): string {
  if (!locale) return 'en'
  const normalised = locale.replace('_', '-').toLowerCase()
  const exact = DOCUMENSO_SUPPORTED_LANGS.find(
    (c) => c.toLowerCase() === normalised
  )
  if (exact) return exact
  const base = normalised.split('-')[0]
  const byBase = DOCUMENSO_SUPPORTED_LANGS.find(
    (c) => c.split('-')[0].toLowerCase() === base
  )
  return byBase ?? 'en'
}
