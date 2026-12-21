import { useQuery } from '@apollo/client/react'
import { useEffect, useMemo, useState } from 'react'

import { MaterialVariantAvailabilityDocument } from '@/graphql/api/generated'

import {
  parseVariantAvailability,
  type VariantCombinationAvailability,
} from './materialVariantsUtils'

const NO_COMBINATIONS: VariantCombinationAvailability[] = []

/**
 * Stock of every combination, and its free units when dates are known
 * (COM-247). Dates come from the booking store as YYYY-MM-DD strings.
 */
export function useMaterialVariantAvailability(
  materialId: string | undefined,
  startDate?: string | null,
  endDate?: string | null,
  excludeBookingId?: string | null
) {
  const { data, loading } = useQuery(MaterialVariantAvailabilityDocument, {
    skip: !materialId,
    // The cache is persisted: free units must be refetched on every visit.
    fetchPolicy: 'cache-and-network',
    variables: {
      materialId: materialId ?? '',
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      excludeBookingId: excludeBookingId || undefined,
    },
  })
  const fresh = useMemo(
    () =>
      data
        ? parseVariantAvailability(
            data.materialMaterialVariantAvailability?.combinationsJson
          )
        : null,
    [data]
  )
  // While new dates load, keep the material's last figures: the composer
  // grid would otherwise collapse meanwhile.
  const [kept, setKept] = useState<{
    materialId?: string
    combinations: VariantCombinationAvailability[]
  }>({ combinations: NO_COMBINATIONS })
  useEffect(() => {
    if (fresh) setKept({ materialId, combinations: fresh })
  }, [fresh, materialId])
  const combinations =
    fresh ??
    (kept.materialId === materialId ? kept.combinations : NO_COMBINATIONS)

  return { combinations, loading }
}
