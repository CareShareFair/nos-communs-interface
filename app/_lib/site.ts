/**
 * Canonical site origin for SEO (metadataBase, sitemap, robots). Override per
 * environment with `NEXT_PUBLIC_SITE_URL`; defaults to the production domain.
 */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ?? 'https://communo.app'
