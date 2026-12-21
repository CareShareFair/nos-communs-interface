'use client'

import { type ReactNode, useEffect, useState } from 'react'

import { ensureOidcUserFreshForApi } from '@/auth/ensureOidcUserFreshForApi'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import {
  CommunitiesRoutes,
  StaticPagesRoutes,
  UserRoutes,
} from '@/routes/_hooks/routes.enum'
import { grantForCommunityContextualPath } from '@/routes/loaders/contextualDashboardLoaders'
import { generatePath, useLocation, useNavigate, useParams } from '@/routing'
import { isGranted } from '@/utils/isGranted'

/**
 * Client guard for the `c/:slug` area, mounted in `app/c/[slug]/layout.tsx`. Runs
 * the access checks (fresh OIDC token → grant for the current path → render),
 * shows `FullScreenLoader` while resolving, and navigates away on failure.
 */
export const CommunityContextualGuard = ({
  children,
}: {
  children: ReactNode
}) => {
  const { slug } = useParams<{ slug?: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const [allowed, setAllowed] = useState(false)

  useEffect(() => {
    let active = true
    const run = async () => {
      if (!slug) {
        navigate(StaticPagesRoutes.Home, { replace: true })
        return
      }
      const user = await ensureOidcUserFreshForApi({
        source: 'isGranted',
        operationName: null,
      })
      if (!active) return
      if (!user?.access_token) {
        navigate(generatePath(UserRoutes.Login), { replace: true })
        return
      }
      let grant
      try {
        grant = grantForCommunityContextualPath(location.pathname, slug)
      } catch {
        navigate(StaticPagesRoutes.Home, { replace: true })
        return
      }
      const isAllowed = await isGranted({
        attribute: grant.attribute,
        resource: grant.buildResource(slug),
        accessToken: user.access_token,
      })
      if (!active) return
      if (!isAllowed) {
        navigate(generatePath(CommunitiesRoutes.Show, { slug }), {
          replace: true,
        })
        return
      }
      setAllowed(true)
    }
    void run()
    return () => {
      active = false
    }
  }, [slug, location.pathname, navigate])

  if (!allowed) return <FullScreenLoader />
  return <>{children}</>
}
