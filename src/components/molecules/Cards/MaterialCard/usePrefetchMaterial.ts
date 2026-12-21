import { useApolloClient } from '@apollo/client/react'
import { useCallback } from 'react'

import { ShowMaterialDocument } from '@/graphql/api/generated'
import { usePrefetchOnIntent } from '@/hooks/usePrefetchOnIntent'
import { STATUTS_FICHE_OBJET } from '@/nosCommuns/statutsFicheObjet'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

/**
 * Warms the material detail query on hover/focus intent so opening a card from a
 * list resolves from the Apollo cache instantly. Mirrors exactly the query +
 * variables MaterialShowView runs (same cache key), deduped per slug for the
 * session, cache-first so an already-cached slug costs nothing. Timing/cleanup
 * live in usePrefetchOnIntent.
 */
const prefetched = new Set<string>()

export function usePrefetchMaterial(slug?: string) {
  const client = useApolloClient()

  const run = useCallback(() => {
    if (!slug || prefetched.has(slug)) return
    prefetched.add(slug)
    void client
      .query({
        query: ShowMaterialDocument,
        variables: {
          id: generatePath(PoolingRoutes.IRI, { slug }),
          statuses: STATUTS_FICHE_OBJET,
        },
        fetchPolicy: 'cache-first',
      })
      .catch(() => {
        // Allow a retry on a later hover if the prefetch failed.
        prefetched.delete(slug)
      })
  }, [client, slug])

  return usePrefetchOnIntent(run)
}
