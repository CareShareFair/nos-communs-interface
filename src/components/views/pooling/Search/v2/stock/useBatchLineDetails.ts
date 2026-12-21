import { useApolloClient } from '@apollo/client/react'
import { useEffect, useMemo, useState } from 'react'

import { SearchBatchLineMaterialDocument } from '@/graphql/api/generated'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

import type { BatchBookingLine } from './batchBooking'
import {
  type BatchLineDetails,
  type BatchLineDetailsOf,
  toBatchLineDetails,
} from './batchLineDetails'

const NONE: BatchLineDetailsOf = new Map()

export type BatchLineDetailsState = {
  detailsOf: BatchLineDetailsOf
  /** Some lines are still being asked: nothing is known of them yet. */
  loading: boolean
}

/**
 * The details of each material of the batch (COM-281), asked when the confirmation opens: one
 * small query per line (ten at most), from the cache when the material page or a previous
 * confirmation already had it. A material the API does not answer (out of reach, a network
 * failure) is left out: the API applies its guards to each line anyway, and the report says.
 */
export const useBatchLineDetails = (
  lines: BatchBookingLine[] | null
): BatchLineDetailsState => {
  const client = useApolloClient()
  const [state, setState] = useState<{
    key: string
    detailsOf: BatchLineDetailsOf
  }>({ key: '', detailsOf: NONE })
  const key = useMemo(
    () => (lines ?? []).map((line) => line.slug).join('|'),
    [lines]
  )

  useEffect(() => {
    if (!lines || lines.length === 0) {
      return
    }
    let cancelled = false
    void Promise.all(
      lines.map(async (line): Promise<[string, BatchLineDetails] | null> => {
        try {
          const { data } = await client.query({
            query: SearchBatchLineMaterialDocument,
            variables: {
              id: generatePath(PoolingRoutes.IRI, { slug: line.slug }),
            },
            fetchPolicy: 'cache-first',
          })

          return data?.material
            ? [line.materialId, toBatchLineDetails(data.material, line.name)]
            : null
        } catch {
          return null
        }
      })
    ).then((entries) => {
      if (!cancelled) {
        setState({
          key,
          detailsOf: new Map(
            entries.filter(
              (entry): entry is [string, BatchLineDetails] => entry !== null
            )
          ),
        })
      }
    })

    return () => {
      cancelled = true
    }
  }, [client, lines, key])

  const current = state.key === key
  return {
    detailsOf: current ? state.detailsOf : NONE,
    loading: !!lines && lines.length > 0 && !current,
  }
}
