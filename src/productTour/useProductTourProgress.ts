import { useMutation, useQuery } from '@apollo/client/react'
import { useCallback } from 'react'

import {
  ProductTourProgressDocument,
  SaveProductTourProgressDocument,
} from '@/graphql/api/generated'

export function useProductTourProgress(tourId: string | null) {
  const skip = !tourId

  const { data, loading, refetch } = useQuery(ProductTourProgressDocument, {
    variables: { tourId: tourId ?? '' },
    skip,
    fetchPolicy: 'network-only',
  })

  const [runSave] = useMutation(SaveProductTourProgressDocument)

  const saveProgress = useCallback(
    async (opts: {
      currentStepIndex?: number
      completed?: boolean
      /** When false, skip refetch (keeps Apollo cache stable during an active Driver.js flow). */
      refetch?: boolean
    }) => {
      if (!tourId) {
        return
      }
      await runSave({
        variables: {
          input: {
            tourId,
            currentStepIndex: opts.currentStepIndex,
            completed: opts.completed,
          },
        },
      })
      if (opts.refetch !== false) {
        await refetch()
      }
    },
    [runSave, refetch, tourId]
  )

  const progress = skip
    ? null
    : data?.progressProductTourProgressGraphQlResource

  return {
    loading,
    progress,
    saveProgress,
    refetchProgress: refetch,
  }
}
