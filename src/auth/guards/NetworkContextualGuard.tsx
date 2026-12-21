'use client'

import { type ReactNode, useEffect, useState } from 'react'

import { ensureOidcUserFreshForApi } from '@/auth/ensureOidcUserFreshForApi'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { grantNetworkEdit } from '@/routes/_hooks/requireAuthGrants'
import {
  NetworksRoutes,
  StaticPagesRoutes,
  UserRoutes,
} from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate, useParams } from '@/routing'
import { isGranted } from '@/utils/isGranted'

/**
 * Client guard for the `n/:slug` area — App Router replacement for
 * `networkContextualSpaceClientLoader`. Mounted in `app/n/[slug]/layout.tsx`
 * (It. 5). Same checks (fresh OIDC token → `grantNetworkEdit` → render),
 * `FullScreenLoader` while resolving, router redirect on failure.
 */
export const NetworkContextualGuard = ({
  children,
}: {
  children: ReactNode
}) => {
  const { slug } = useParams<{ slug?: string }>()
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
      const isAllowed = await isGranted({
        attribute: grantNetworkEdit.attribute,
        resource: grantNetworkEdit.buildResource(slug),
        accessToken: user.access_token,
      })
      if (!active) return
      if (!isAllowed) {
        navigate(generatePath(NetworksRoutes.MyShow, { slug }), {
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
  }, [slug, navigate])

  if (!allowed) return <FullScreenLoader />
  return <>{children}</>
}
