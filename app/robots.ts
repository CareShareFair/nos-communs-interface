import type { MetadataRoute } from 'next'

import { SITE_URL } from './_lib/site'

/**
 * robots.txt (It. 9). Public/marketing pages are indexable; authenticated and
 * contextual areas are disallowed (no SEO value, and they redirect to login).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/admin',
        '/my',
        '/c/',
        '/n/',
        '/auth/',
        '/logout',
        '/redirect',
        // Nos Communs (chantier 5 du lot 1) : les fiches « en vitrine » restent hors des
        // moteurs de recherche (prénom, photos) ; un lien partagé, lui, s'ouvre sans compte.
        '/pooling/',
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
