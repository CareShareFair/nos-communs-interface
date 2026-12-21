import type { MetadataRoute } from 'next'

import { SITE_URL } from './_lib/site'

/**
 * sitemap.xml (It. 9) — static public routes. Data-driven entries (published
 * communities, public user profiles via a GraphQL query) are the iterative next
 * step, once a server-side data path exists (Apollo SSR).
 */
const PUBLIC_PATHS = [
  '/',
  '/contact',
  '/contribute',
  '/donate',
  '/communities/discover',
]

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date()
  return PUBLIC_PATHS.map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency: 'weekly',
    priority: path === '/' ? 1 : 0.7,
  }))
}
