import type { Metadata } from 'next'

import { serverGraphql } from '../../../_lib/serverGraphql'
import UserShowClient from './UserShowClient'

/**
 * `/user/[slug]` — SSR/RSC prototype (It. 9), same pattern as `/communities/[slug]`:
 * a Server Component whose `generateMetadata` fetches the public profile on the
 * server for per-user `<title>`/OG. Body stays client-only for now.
 */
const USER_META_QUERY = `
  query UserSsrMeta($id: ID!) {
    user(id: $id) {
      fullname
      slug
      city
      avatar { contentUrl }
    }
  }
`

interface UserMeta {
  user: {
    fullname: string
    slug: string
    city?: string | null
    avatar?: { contentUrl?: string | null } | null
  } | null
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const data = await serverGraphql<UserMeta>(USER_META_QUERY, {
    id: `/users/${slug}`,
  })
  const user = data?.user
  if (!user) return {}

  const description = `Profil de ${user.fullname}${user.city ? ` à ${user.city}` : ''} sur Communo.`

  return {
    title: user.fullname,
    description,
    alternates: { canonical: `/user/${user.slug}` },
    openGraph: {
      title: user.fullname,
      description,
      url: `/user/${user.slug}`,
      images: user.avatar?.contentUrl ? [user.avatar.contentUrl] : undefined,
    },
  }
}

export default function UserShowPage() {
  return <UserShowClient />
}
