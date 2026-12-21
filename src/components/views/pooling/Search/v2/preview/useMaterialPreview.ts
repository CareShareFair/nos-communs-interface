import { useQuery } from '@apollo/client/react'
import { useMemo } from 'react'

import {
  SearchPreviewPickupDocument,
  ShowMaterialDocument,
} from '@/graphql/api/generated'
import { STATUTS_FICHE_OBJET } from '@/nosCommuns/statutsFicheObjet'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

/**
 * The material of the preview: exactly the material page's query (`ShowMaterialDocument`, same
 * variables), so the hover prefetch of the results (`usePrefetchMaterial`) makes it instant,
 * and the cached entry (prefetch, material page) is the same data — the search, the preview
 * and the page all run in the app's global context (COM-269).
 */
export const useMaterialPreview = (slug: string | null) => {
  const id = generatePath(PoolingRoutes.IRI, { slug: slug ?? '' })

  const { data, error, loading } = useQuery(ShowMaterialDocument, {
    variables: { id, statuses: STATUTS_FICHE_OBJET },
    skip: !slug,
    fetchPolicy: 'cache-first',
  })
  // Addresses of the units, apart: `showMaterial` is at the API's complexity limit.
  const { data: pickupData } = useQuery(SearchPreviewPickupDocument, {
    variables: { id },
    skip: !slug,
    fetchPolicy: 'no-cache',
  })

  const material = slug ? (data?.material ?? null) : null
  const pickupEdges = pickupData?.material?.instances?.edges
  const pickupInstances = useMemo(
    () => (pickupEdges ?? []).map((edge) => edge?.node),
    [pickupEdges]
  )

  return {
    material,
    /** Units with their address; empty until loaded (the owner's town stands in). */
    pickupInstances,
    loading: !!slug && loading && !material,
    /** Failed, or the material is not visible (any more) in this context. */
    failed: !!slug && !loading && !material,
    error,
  }
}
