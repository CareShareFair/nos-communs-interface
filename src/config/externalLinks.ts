import { env } from './env'

/**
 * Links to pages hosted outside this app — chiefly the marketing site (`web/`),
 * which owns all public-facing plan and pricing content since the in-app
 * `/pricing` page was removed.
 */

/**
 * URL of the pricing section on the marketing site. It is an anchor on the
 * marketing home page (`web/src/components/PricingSection.tsx` renders
 * `id="pricing"`), not a standalone route — mirror any change made there.
 *
 * Exported separately from `webPricingUrl` so it can be unit-tested without
 * environment plumbing.
 */
export const buildWebPricingUrl = (
  webUrl: string | undefined
): string | undefined =>
  webUrl ? `${webUrl.replace(/\/+$/, '')}/#pricing` : undefined

/**
 * `undefined` when `NEXT_PUBLIC_WEB_URL` is unset (E2E, bare dev setups) — same
 * guard as the marketing-site redirect in `HomeView`. Callers must fall back to
 * an in-app destination rather than render a dead link.
 */
export const webPricingUrl: string | undefined = buildWebPricingUrl(env.WEB_URL)

/**
 * Production marketing site, used when `NEXT_PUBLIC_WEB_URL` is unset so the
 * legal pages (which only live there) are still reachable.
 */
export const DEFAULT_WEB_URL = 'https://www.communo.app'

/** Legal pages hosted on the marketing site (`web/src/app/<page>`). */
export type WebLegalPage = 'privacy' | 'terms'

/**
 * URL of a legal page on the marketing site, in the reader's language. The
 * site serves French un-prefixed and English under `/en` (see
 * `web/src/i18n/locale-path.ts`); any other language falls back to French.
 */
export const buildWebLegalUrl = (
  webUrl: string | undefined,
  page: WebLegalPage,
  locale?: string
): string => {
  const base = (webUrl || DEFAULT_WEB_URL).replace(/\/+$/, '')
  const prefix = locale?.toLowerCase().startsWith('en') ? '/en' : ''
  return `${base}${prefix}/${page}`
}
