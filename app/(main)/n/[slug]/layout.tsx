'use client'

import type { ReactNode } from 'react'

import { NetworkContextualGuard } from '@/auth/guards/NetworkContextualGuard'
import { networkContextualSpaceRouteId } from '@/routes/loaders/contextualDashboardLoaders'
import { RouteLoaderDataProvider, useParams } from '@/routing'

/**
 * Contextual network space (`/n/:slug`). Mirrors the community layout:
 * `NetworkContextualGuard` replaces `networkContextualSpaceClientLoader` and
 * `{ kind, slug }` is exposed for `useRouteLoaderData(networkContextualSpaceRouteId)`.
 * The chrome is provided by the child route groups: `(network)` renders the
 * profile sidebar plus the persistent header and horizontal section nav around
 * the network facets; `(workspace)` renders the profile sidebar alone around
 * materials/bookings.
 */
export default function NetworkContextualLayout({
  children,
}: {
  children: ReactNode
}) {
  const { slug } = useParams<{ slug: string }>()
  return (
    <NetworkContextualGuard>
      <RouteLoaderDataProvider
        id={networkContextualSpaceRouteId}
        data={{ kind: 'network', slug }}
      >
        {children}
      </RouteLoaderDataProvider>
    </NetworkContextualGuard>
  )
}
