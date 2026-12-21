import { useCallback, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import type { SearchState } from '../searchParams'
import type { SearchFacetsResult } from '../useSearchFacets'
import type { UpdateSearch } from '../useTrackedSearchParams'
import {
  type ActiveFilterChip,
  activeFilterChips,
  clearFiltersPatch,
} from './activeFilters'

export type ActiveFilters = {
  chips: ActiveFilterChip[]
  /** Label of a category slug: the last one the counters gave, else the slug. */
  categoryLabel: (slug: string) => string
  clearAll: () => void
}

/**
 * Chips of the active filters and "clear all". Category labels come from the counters and are
 * remembered, so a chip keeps its label while the next counters load or when they degrade.
 */
export const useActiveFilters = (
  state: SearchState,
  applied: ReadonlySet<keyof SearchState>,
  { facets }: Pick<SearchFacetsResult, 'facets'>,
  updateSearch: UpdateSearch,
  /** `around` before the map area was searched (see `ChipLabels`). */
  previousAround: string | null = null
): ActiveFilters => {
  const { t, i18n } = useTranslation()
  const labels = useRef(new Map<string, string>())

  const categoryLabel = useMemo(() => {
    for (const category of facets?.categories ?? []) {
      labels.current.set(category.slug, category.label)
    }

    return (slug: string) => labels.current.get(slug) ?? slug
  }, [facets])

  const language = i18n?.language
  const formatDay = useCallback(
    (day: string) =>
      new Date(`${day}T00:00:00`).toLocaleDateString(language, {
        day: 'numeric',
        month: 'short',
      }),
    [language]
  )

  const chips = useMemo(
    () =>
      activeFilterChips(state, applied, {
        t: (key, options) => String(t(key, options)),
        categoryLabel,
        formatDay,
        previousAround,
      }),
    [state, applied, t, categoryLabel, formatDay, previousAround]
  )

  const clearAll = useCallback(
    () => updateSearch(clearFiltersPatch(state)),
    [state, updateSearch]
  )

  return { chips, categoryLabel, clearAll }
}
