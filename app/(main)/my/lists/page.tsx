'use client'

import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { Navigate } from '@/routing'

/**
 * "Mes listes" is hidden for now (unused feature we don't want to promote):
 * the route redirects to the user's materials instead of rendering the view.
 * The `MyListsView` component is kept so it can be re-enabled later.
 */
export default function MyListsHidden() {
  return <Navigate to={PoolingRoutes.MyMaterials} replace />
}
