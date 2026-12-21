import { useQuery } from '@apollo/client/react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { SharingPanel_CandidatesPageDocument } from '@/graphql/api/generated'

import {
  parseSharingNodes,
  SECTION_WITHOUT_NETWORK,
  SHARING_ROOTS_PER_PAGE,
  SharingCandidateNode,
} from './sharingTypes'

export interface SectionCandidatesOptions {
  materialId: string | null
  ownerCircleIris: string[]
  /** Network slug, or SECTION_WITHOUT_NETWORK for the networkless bucket. */
  sectionKey: string
  /** Flat server-side search across the whole scope (section is ignored). */
  searchTerms?: string
  pageSize?: number
  skip?: boolean
}

export interface SectionCandidatesResult {
  nodes: SharingCandidateNode[]
  totalRoots: number
  hasMore: boolean
  loading: boolean
  loadingMore: boolean
  error: boolean
  loadMore: () => void
}

/**
 * One paginated section of sharing candidates. Pagination unit is the root
 * community (children ride along with their parent), "load more" appends the
 * next page to the accumulated list.
 */
export const useSectionCandidates = ({
  materialId,
  ownerCircleIris,
  sectionKey,
  searchTerms,
  pageSize = SHARING_ROOTS_PER_PAGE,
  skip = false,
}: SectionCandidatesOptions): SectionCandidatesResult => {
  const isSearch = Boolean(searchTerms && searchTerms.trim() !== '')

  const baseVariables = useMemo(
    () => ({
      materialId,
      ownerCircleIris,
      networkId:
        !isSearch && sectionKey !== SECTION_WITHOUT_NETWORK ? sectionKey : null,
      withoutNetwork: !isSearch && sectionKey === SECTION_WITHOUT_NETWORK,
      searchTerms: isSearch ? searchTerms?.trim() : null,
      limit: pageSize,
    }),
    [materialId, ownerCircleIris, sectionKey, isSearch, searchTerms, pageSize]
  )

  const { data, loading, error, fetchMore } = useQuery(
    SharingPanel_CandidatesPageDocument,
    {
      variables: { ...baseVariables, offset: 0 },
      skip,
      fetchPolicy: 'cache-and-network',
    }
  )

  // Pages beyond the first, accumulated manually (each page has its own
  // cache identity server-side, so Apollo does not merge them for us).
  const [extraNodes, setExtraNodes] = useState<SharingCandidateNode[]>([])
  const [loadingMore, setLoadingMore] = useState(false)

  // Any change of scope/section/search restarts the accumulation.
  const resetKey = JSON.stringify(baseVariables)
  const previousResetKey = useRef(resetKey)
  useEffect(() => {
    if (previousResetKey.current !== resetKey) {
      previousResetKey.current = resetKey
      setExtraNodes([])
    }
  }, [resetKey])

  const firstPageNodes = useMemo(
    () => parseSharingNodes(data?.materialSharingCandidatesPage?.nodesJson),
    [data?.materialSharingCandidatesPage?.nodesJson]
  )

  const nodes = useMemo(
    () => [...firstPageNodes, ...extraNodes],
    [firstPageNodes, extraNodes]
  )

  const totalRoots = data?.materialSharingCandidatesPage?.totalRoots ?? 0
  const loadedRoots = nodes.length
  const hasMore = loadedRoots < totalRoots

  const loadMore = () => {
    if (loadingMore || !hasMore) return
    setLoadingMore(true)
    fetchMore({ variables: { ...baseVariables, offset: loadedRoots } })
      .then((result) => {
        const nextNodes = parseSharingNodes(
          result.data?.materialSharingCandidatesPage?.nodesJson
        )
        setExtraNodes((prev) => [...prev, ...nextNodes])
      })
      .finally(() => {
        setLoadingMore(false)
      })
  }

  return {
    nodes,
    totalRoots,
    hasMore,
    loading: loading && firstPageNodes.length === 0,
    loadingMore,
    error: Boolean(error),
    loadMore,
  }
}
