import { useLazyQuery } from '@apollo/client/react'
import { useEffect, useMemo, useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { useDebounce } from 'react-use'

import {
  CategoryPicker_SimilarDocument,
  CategoryPicker_SuggestionsDocument,
} from '@/graphql/api/generated'

import { InformationFormValues } from '../types'
import {
  type CategoryNode,
  nameMatchesCategoryPath,
  nodesFromEdges,
} from './categoryTreeUtils'

const MIN_NAME_LENGTH = 3
const DEBOUNCE_MS = 500
const MAX_SUGGESTIONS = 5

/**
 * Two-stage suggestions from the typed material name:
 * 1. Similar materials first — categories actually used by materials whose
 *    name matches (server-side ranking by usage), the strongest signal.
 * 2. Fallback — plain category search (OpenSearch) behind the client-side
 *    lexical confidence gate, only when stage 1 has nothing confident.
 */
export const useCategorySuggestions = ({
  selectedIds,
  enabled,
  getPathText,
}: {
  selectedIds: string[]
  enabled: boolean
  /** Full path label of a category ("Bricolage › Perçage"), used as the confidence source */
  getPathText: (node: CategoryNode) => string
}) => {
  const { control } = useFormContext<InformationFormValues>()
  const name = useWatch({ control, name: 'name' })
  const [debouncedName, setDebouncedName] = useState('')

  useDebounce(() => setDebouncedName((name ?? '').trim()), DEBOUNCE_MS, [name])

  const [fetchSimilar, { data: similarData, loading: similarLoading }] =
    useLazyQuery(CategoryPicker_SimilarDocument)
  const [fetchFallback, { data: fallbackData }] = useLazyQuery(
    CategoryPicker_SuggestionsDocument
  )

  const isActive = enabled && debouncedName.length >= MIN_NAME_LENGTH

  useEffect(() => {
    if (!isActive) return
    fetchSimilar({ variables: { q: debouncedName, first: MAX_SUGGESTIONS } })
  }, [debouncedName, fetchSimilar, isActive])

  const similarNodes = useMemo(
    () => nodesFromEdges(similarData?.suggestMaterialCategories?.edges),
    [similarData]
  )

  // Fallback only once the similar query resolved empty for the current name
  useEffect(() => {
    if (!isActive || similarLoading || !similarData) return
    if (similarNodes.length > 0) return
    fetchFallback({ variables: { q: debouncedName, first: MAX_SUGGESTIONS } })
  }, [
    debouncedName,
    fetchFallback,
    isActive,
    similarData,
    similarLoading,
    similarNodes,
  ])

  const suggestions: CategoryNode[] = useMemo(() => {
    if (!isActive || similarLoading) return []

    const similar = similarNodes.filter(
      (node) => !selectedIds.includes(node.id)
    )
    if (similar.length > 0) return similar

    // The lexical gate re-checks against the CURRENT name, which also shields
    // us from stale fallback results kept by Apollo for the previous name.
    return nodesFromEdges(fallbackData?.searchMaterialCategories?.edges)
      .filter((node) => !selectedIds.includes(node.id))
      .filter((node) =>
        nameMatchesCategoryPath(debouncedName, getPathText(node))
      )
  }, [
    debouncedName,
    fallbackData,
    getPathText,
    isActive,
    selectedIds,
    similarLoading,
    similarNodes,
  ])

  return { suggestions, materialName: debouncedName }
}
