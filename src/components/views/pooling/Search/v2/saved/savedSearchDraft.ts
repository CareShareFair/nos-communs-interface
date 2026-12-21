import { activeFilterChips, type ChipLabels } from '../facets/activeFilters'
import {
  loadSearchParams,
  type SearchState,
  WHERE_CIRCLE_PREFIX,
  WHERE_NETWORK_PREFIX,
} from '../searchParams'
import {
  CRITERIA_KEYS,
  criteriaToSearchPatch,
  type SavedSearchCriteria,
} from './savedSearchCriteria'

/**
 * What a saved search looks like to the user: its criteria as short labels (the recap of the
 * save dialog, the chips of "my searches") and the name it is given by default.
 */

export type SavedSearchLabels = ChipLabels & {
  /** Label of a "where" entry (`c:<slug>` / `n:<slug>`): the community's name when known. */
  whereLabel: (entry: string) => string
  /** "for <circle>", when the search is made for a community. */
  forName?: string | null
}

const EVERY_CRITERION = new Set<keyof SearchState>(CRITERIA_KEYS)

/** A full search state holding only `criteria` (the page's defaults for the rest). */
export const stateFromCriteria = (criteria: SavedSearchCriteria): SearchState =>
  ({
    ...loadSearchParams(new URLSearchParams()),
    ...criteriaToSearchPatch(criteria),
  }) as SearchState

/** `grand-lyon` → `Grand lyon`: a slug when no name is known. */
export const humanizeSlug = (slug: string): string => {
  const words = slug.replace(/[-_]+/g, ' ').trim()

  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** Default "where" label: the slug, humanised. */
export const whereSlugLabel = (entry: string): string =>
  humanizeSlug(
    entry.startsWith(WHERE_CIRCLE_PREFIX) ||
      entry.startsWith(WHERE_NETWORK_PREFIX)
      ? entry.slice(2)
      : entry
  )

/**
 * The criteria as labels, in the order the page shows them: the query, for whom, where, then
 * the filter chips (dates, quantity, categories, distance, price, other criteria).
 */
export const criteriaRecap = (
  criteria: SavedSearchCriteria,
  labels: SavedSearchLabels
): string[] => {
  const recap: string[] = []
  if (criteria.q) {
    recap.push(criteria.q)
  }
  if (labels.forName) {
    recap.push(
      labels.t('pooling.search.v2.save.recap.for', { name: labels.forName })
    )
  }
  for (const entry of criteria.in ?? []) {
    recap.push(labels.whereLabel(entry))
  }
  for (const chip of activeFilterChips(
    stateFromCriteria(criteria),
    EVERY_CRITERION,
    labels
  )) {
    recap.push(chip.label)
  }

  return recap
}

const MAX_NAME_LENGTH = 80

/**
 * The name proposed for a saved search: its recap joined with " · ", cut to a reasonable
 * length, or `fallback` for the empty search ("everything new").
 */
export const defaultSearchName = (
  criteria: SavedSearchCriteria,
  labels: SavedSearchLabels,
  fallback: string
): string => {
  const parts = criteriaRecap(criteria, labels)
  if (parts.length === 0) {
    return fallback
  }
  let name = parts[0]
  for (const part of parts.slice(1)) {
    const next = `${name} · ${part}`
    if (next.length > MAX_NAME_LENGTH) {
      break
    }
    name = next
  }

  return name.slice(0, MAX_NAME_LENGTH)
}
