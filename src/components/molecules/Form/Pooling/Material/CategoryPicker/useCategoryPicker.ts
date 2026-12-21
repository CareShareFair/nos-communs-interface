import { useQuery } from '@apollo/client/react'
import { useCallback, useMemo, useState } from 'react'
import { useController, useFormContext } from 'react-hook-form'

import { CategoryPicker_CategoriesDocument } from '@/graphql/api/generated'

import { InformationFormValues } from '../types'
import {
  buildChildrenMap,
  buildNodesById,
  buildPathMap,
  buildSearchableName,
  type CategoryMatch,
  type CategoryNode,
  matchSearchable,
  nodesFromEdges,
  normalizeText,
} from './categoryTreeUtils'

/** Nos Communs : « Autres », « Autres (bricolage) »… */
const estAutres = (name: string | null | undefined): boolean =>
  /^autres\b/i.test((name ?? '').trim())

const MAX_SEARCH_RESULTS = 50

export type CategorySearchResult = {
  node: CategoryNode
  match: CategoryMatch
  /** Path of the PARENT ("Outillage › Nettoyage"), empty for roots */
  parentPath: string
}

export type CategoryBreadcrumbItem = {
  /** null = root ("all categories") */
  id: string | null
  name: string | null
}

export const useCategoryPicker = () => {
  const { control } = useFormContext<InformationFormValues>()
  const {
    field: { value, onChange },
  } = useController<InformationFormValues, 'categories'>({
    name: 'categories',
    control,
  })
  const selectedIds = useMemo(() => value ?? [], [value])

  const { data, loading, error } = useQuery(CategoryPicker_CategoriesDocument, {
    variables: { first: 500 },
  })

  const nodes = useMemo(
    () => nodesFromEdges(data?.materialCategories?.edges),
    [data]
  )
  const nodesById = useMemo(() => buildNodesById(nodes), [nodes])
  const childrenMap = useMemo(() => buildChildrenMap(nodes), [nodes])
  const pathMap = useMemo(() => buildPathMap(nodes), [nodes])
  // Normalization is the expensive part of matching: do it once per node, not
  // once per node per keystroke.
  const searchableNodes = useMemo(
    () =>
      nodes.map((node) => ({
        node,
        searchable: buildSearchableName(node.name),
      })),
    [nodes]
  )

  const [searchInput, setSearchInput] = useState('')
  const [drillPath, setDrillPath] = useState<string[]>([])
  const isSearching = searchInput.trim() !== ''

  const toggleCategory = useCallback(
    (id: string) => {
      onChange(
        selectedIds.includes(id)
          ? selectedIds.filter((selectedId) => selectedId !== id)
          : [...selectedIds, id]
      )
    },
    [onChange, selectedIds]
  )

  const removeCategory = useCallback(
    (id: string) => {
      onChange(selectedIds.filter((selectedId) => selectedId !== id))
    },
    [onChange, selectedIds]
  )

  /** Suggestions add + clear search, per the validated design */
  const applySuggestion = useCallback(
    (id: string) => {
      if (!selectedIds.includes(id)) {
        onChange([...selectedIds, id])
      }
      setSearchInput('')
    },
    [onChange, selectedIds]
  )

  const { searchResults, searchTotal } = useMemo(() => {
    if (!isSearching) {
      return { searchResults: [] as CategorySearchResult[], searchTotal: 0 }
    }
    const normalizedQuery = normalizeText(searchInput.trim())
    const matches: CategorySearchResult[] = []
    for (const { node, searchable } of searchableNodes) {
      const match = matchSearchable(searchable, normalizedQuery)
      if (!match) continue
      const parentPath = node.parent
        ? (pathMap.get(node.parent.id) ?? node.parent.name)
        : ''
      matches.push({ node, match, parentPath })
    }
    // Best matches first — the cap must never hide an exact hit: earlier match
    // position wins, then shorter (more exact) names, then alphabetical.
    matches.sort(
      (a, b) =>
        a.match.start - b.match.start ||
        a.node.name.length - b.node.name.length ||
        a.node.name.localeCompare(b.node.name, undefined, {
          sensitivity: 'base',
        })
    )
    return {
      searchResults: matches.slice(0, MAX_SEARCH_RESULTS),
      searchTotal: matches.length,
    }
  }, [isSearching, pathMap, searchInput, searchableNodes])

  const currentParentId = drillPath[drillPath.length - 1] ?? null
  const drillRows = useMemo(
    () =>
      // Nos Communs : « Autres » toujours en dernier dans une liste.
      [...(childrenMap.get(currentParentId) ?? [])]
        .sort((a, b) => Number(estAutres(a.name)) - Number(estAutres(b.name)))
        .map((node) => ({
          node,
          childrenCount: childrenMap.get(node.id)?.length ?? 0,
        })),
    [childrenMap, currentParentId]
  )

  const breadcrumb = useMemo((): CategoryBreadcrumbItem[] => {
    const items: CategoryBreadcrumbItem[] = [{ id: null, name: null }]
    for (const id of drillPath) {
      items.push({ id, name: nodesById.get(id)?.name ?? null })
    }
    return items
  }, [drillPath, nodesById])

  const drillInto = useCallback((id: string) => {
    setDrillPath((path) => [...path, id])
  }, [])

  /** null = back to root */
  const goToCrumb = useCallback((id: string | null) => {
    setDrillPath((path) =>
      id === null ? [] : path.slice(0, path.indexOf(id) + 1)
    )
  }, [])

  const labelFor = useCallback(
    (id: string): string | null =>
      pathMap.get(id) ?? nodesById.get(id)?.name ?? null,
    [nodesById, pathMap]
  )

  return {
    loading,
    error,
    selectedIds,
    toggleCategory,
    removeCategory,
    applySuggestion,
    labelFor,
    nodesById,
    searchInput,
    setSearchInput,
    isSearching,
    searchResults,
    searchTotal,
    drillRows,
    breadcrumb,
    drillInto,
    goToCrumb,
  }
}
