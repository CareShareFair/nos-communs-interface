'use client'

import type { ReactNode } from 'react'

import { CommunityContextualGuard } from '@/auth/guards/CommunityContextualGuard'
import { communityContextualSpaceRouteId } from '@/routes/loaders/contextualDashboardLoaders'
import { RouteLoaderDataProvider, useParams } from '@/routing'

/**
 * Contextual community space (`/c/:slug`). `CommunityContextualGuard` gates
 * access and `{ kind, slug }` is published via `RouteLoaderDataProvider` for
 * views reading `useRouteLoaderData(communityContextualSpaceRouteId)`. The
 * chrome is provided by the child route groups: `(workspace)` renders the
 * profile sidebar, `(hub)` renders the configuration hub.
 */
export default function CommunityContextualLayout({
  children,
}: {
  children: ReactNode
}) {
  const { slug } = useParams<{ slug: string }>()
  return (
    <CommunityContextualGuard>
      <RouteLoaderDataProvider
        id={communityContextualSpaceRouteId}
        data={{ kind: 'community', slug }}
      >
        {children}
      </RouteLoaderDataProvider>
    </CommunityContextualGuard>
  )
}
