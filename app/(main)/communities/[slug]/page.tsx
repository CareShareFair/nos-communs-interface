import type { Metadata } from 'next'

import { serverGraphql } from '../../../_lib/serverGraphql'
import CommunityShowClient from './CommunityShowClient'

/**
 * `/communities/[slug]` — SSR/RSC prototype (It. 9).
 *
 * This page is a Server Component: `generateMetadata` fetches the community on
 * the server (RSC data fetch) to emit per-community `<title>`/description/OG —
 * the SEO win for public pages. The interactive body stays client-only
 * (`CommunityShowClient`) during the lift-and-shift; rendering the body on the
 * server (lifting the providers' client-only gate + Chakra SSR) is the next step.
 */
const COMMUNITY_META_QUERY = `
  query CommunitySsrMeta($id: ID!) {
    circle(id: $id) {
      name
      description
      slug
      indexable
      city
      logo { contentUrl }
    }
  }
`

interface CommunityMeta {
  circle: {
    name: string
    description?: string | null
    slug: string
    indexable: boolean
    city?: string | null
    logo?: { contentUrl?: string | null } | null
  } | null
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  // Nos Communs (chantier 4) : sans cache, pour qu'une communauté passée « invisible aux
  // non-membres » ne garde pas son nom ni son aperçu de partage pendant 5 minutes.
  const data = await serverGraphql<CommunityMeta>(
    COMMUNITY_META_QUERY,
    { id: `/circles/${slug}` },
    0
  )
  const circle = data?.circle
  // API unreachable, unknown or invisible community → layout defaults, never indexed.
  if (!circle) return { robots: { index: false, follow: false } }

  const description =
    circle.description?.trim().slice(0, 200) ||
    `Découvrez la communauté ${circle.name}${circle.city ? ` à ${circle.city}` : ''} sur Communo.`

  return {
    title: circle.name,
    description,
    alternates: { canonical: `/communities/${circle.slug}` },
    // Respect the community's indexability flag.
    robots: circle.indexable ? undefined : { index: false, follow: false },
    openGraph: {
      title: circle.name,
      description,
      url: `/communities/${circle.slug}`,
      images: circle.logo?.contentUrl ? [circle.logo.contentUrl] : undefined,
    },
  }
}

export default function CommunityShowPage() {
  return <CommunityShowClient />
}
