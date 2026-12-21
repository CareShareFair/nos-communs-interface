'use client'

import { useEffect, useState } from 'react'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { UserRoutes } from '@/routes/_hooks/routes.enum'
import {
  networkShowViewClientLoader,
  type NetworkShowViewLoaderData,
  networkShowViewRouteId,
} from '@/routes/loaders/contextualDashboardLoaders'
import {
  generatePath,
  type LoaderFunctionArgs,
  RouteLoaderDataProvider,
  useNavigate,
  useParams,
} from '@/routing'

import { clientPage } from '../../../_lib/clientPage'

// Loaded client-only (ssr:false) like every phase-1 page.
const NetworkShowView = clientPage(() =>
  import('@/components/views/networks/NetworkShowView').then((m) => ({
    default: m.NetworkShowView,
  }))
)

/**
 * `/networks/:slug` boundary. App Router replacement for the route's
 * `networkShowViewClientLoader`: resolves the loader data (grant + network
 * preview) before rendering, then exposes it via `RouteLoaderDataProvider` so
 * `NetworkShowView` reads it through `useRouteLoaderData(networkShowViewRouteId)`.
 * The loader throws a redirect when unauthenticated → send to login.
 */
export default function NetworkShowRoute() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const [data, setData] = useState<NetworkShowViewLoaderData | null>(null)

  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const result = await networkShowViewClientLoader({
          params: { slug },
        } as unknown as LoaderFunctionArgs)
        if (active) setData(result)
      } catch {
        navigate(generatePath(UserRoutes.Login), { replace: true })
      }
    })()
    return () => {
      active = false
    }
  }, [slug, navigate])

  if (!data) return <FullScreenLoader />

  return (
    <RouteLoaderDataProvider id={networkShowViewRouteId} data={data}>
      <NetworkShowView />
    </RouteLoaderDataProvider>
  )
}
