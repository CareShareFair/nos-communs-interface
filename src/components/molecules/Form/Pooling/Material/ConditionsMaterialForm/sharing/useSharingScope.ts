import { useQuery } from '@apollo/client/react'
import { useMemo } from 'react'

import { SharingPanel_ScopeDocument } from '@/graphql/api/generated'

import { parseSharingSummary, SharingSummary } from './sharingTypes'

export interface SharingScopeVariables {
  materialId: string | null
  ownerCircleIris: string[]
}

/**
 * Loads the sharing scope summary: section skeleton (networks + counters),
 * networkless bucket and out-of-scope shares. Candidates are paginated
 * separately per section (useSectionCandidates).
 */
export const useSharingScope = ({
  materialId,
  ownerCircleIris,
}: SharingScopeVariables): {
  summary: SharingSummary | null
  loading: boolean
  error: boolean
  refetch: () => void
} => {
  const { data, loading, error, refetch } = useQuery(
    SharingPanel_ScopeDocument,
    {
      variables: {
        materialId,
        ownerCircleIris,
      },
      fetchPolicy: 'cache-and-network',
    }
  )

  const summary = useMemo(
    () => parseSharingSummary(data?.materialSharingScope?.summaryJson),
    [data?.materialSharingScope?.summaryJson]
  )

  return {
    summary,
    loading: loading && !summary,
    error: Boolean(error),
    refetch: () => {
      void refetch()
    },
  }
}
