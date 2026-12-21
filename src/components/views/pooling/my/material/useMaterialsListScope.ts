import { useMemo } from 'react'

import { useContext } from '@/hooks/useContext'
import { useLocation } from '@/routing'

/**
 * Materials list scope: align with URL when URL and stored context agree. When they disagree
 * during a context switch (context updates before the URL), follow the active context so
 * GraphQL variables match X-Communo-Context-Iri.
 */
export function useMaterialsListScope() {
  const { isCircle, isNetwork, contextIri } = useContext()
  const location = useLocation()
  const isCommunityPath = location.pathname.startsWith('/c/')
  const isNetworkPath = location.pathname.startsWith('/n/')

  const routeNetworkSlug = useMemo(
    () => location.pathname.match(/^\/n\/([^/]+)/)?.[1],
    [location.pathname]
  )
  const routeCircleSlug = useMemo(
    () => location.pathname.match(/^\/c\/([^/]+)/)?.[1],
    [location.pathname]
  )

  const contextIsNetwork = Boolean(contextIri?.includes('/networks/'))
  const contextIsCircle = Boolean(contextIri?.includes('/circles/'))

  const pathContextScopeMismatch =
    (isNetworkPath && contextIsCircle) || (isCommunityPath && contextIsNetwork)

  const materialsScopeIsNetwork = pathContextScopeMismatch
    ? contextIsNetwork
    : isNetworkPath
      ? true
      : !isCommunityPath && !isNetworkPath && isNetwork

  const materialsScopeIsCircle = pathContextScopeMismatch
    ? contextIsCircle
    : isCommunityPath
      ? true
      : !isCommunityPath && !isNetworkPath && isCircle

  const networkIriForMaterials = useMemo(() => {
    if (!materialsScopeIsNetwork) {
      return ''
    }
    if (contextIri?.includes('/networks/')) {
      return contextIri
    }
    if (isNetworkPath && routeNetworkSlug) {
      return `/networks/${routeNetworkSlug}`
    }
    return ''
  }, [materialsScopeIsNetwork, contextIri, isNetworkPath, routeNetworkSlug])

  return {
    isCommunityPath,
    isNetworkPath,
    routeNetworkSlug,
    routeCircleSlug,
    materialsScopeIsNetwork,
    materialsScopeIsCircle,
    networkIriForMaterials,
    pathContextScopeMismatch,
    contextIsNetwork,
    contextIsCircle,
  }
}
