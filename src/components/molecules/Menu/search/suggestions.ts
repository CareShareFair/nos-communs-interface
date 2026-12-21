import {
  type SearchState,
  serializeSearchUrl,
  WHERE_CIRCLE_PREFIX,
  WHERE_NETWORK_PREFIX,
} from '@/components/views/pooling/Search/v2/searchParams'
import { navSearchContext, navSearchUrl } from '@/contexts/Circles/navSearchUrl'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'

import type {
  CategorySuggestion,
  CircleSuggestion,
  MaterialSuggestion,
  NetworkSuggestion,
  SuggestionGroups,
} from './suggestionGroups'

/**
 * Rows of the nav search field (US-16): what the listbox shows, built from the groups the
 * API answers (see `suggestionGroups`), and where each one leads.
 */

/** A saved search (`MaterialSearchAlert`), reopened from its canonical URL query. */
export type SavedSearch = {
  id: string
  name: string
  /** `q=chaises&cat=mobilier` (see `searchUrlQuery`). */
  searchUrlQuery: string
}

export type SuggestionItem =
  | { kind: 'category'; value: string; category: CategorySuggestion }
  | { kind: 'material'; value: string; material: MaterialSuggestion }
  | { kind: 'circle'; value: string; circle: CircleSuggestion }
  | { kind: 'network'; value: string; network: NetworkSuggestion }
  | { kind: 'recent'; value: string; term: string }
  | { kind: 'saved'; value: string; saved: SavedSearch }
  | { kind: 'query'; value: string; term: string }

export type SuggestionKind = SuggestionItem['kind']

/** Value of the free-text row, the only one that is not keyed by an entity. */
export const QUERY_SUGGESTION_VALUE = 'query'

type BuildInput = {
  /** What is typed, as is. */
  q: string
  groups: SuggestionGroups
  /** Most recent first. */
  recents: ReadonlyArray<string>
  saved: ReadonlyArray<SavedSearch>
  /**
   * On a dedicated space the field never proposes a network: the space is one, and nothing
   * outside it may be suggested, whatever the API answers.
   */
  tenant: boolean
}

/**
 * Rows of the listbox, in display order. An empty field proposes the recent and saved
 * searches; a typed one the categories, materials, communities and networks matching, then
 * the free-text search of what is typed, always last.
 */
export const buildSuggestionItems = ({
  q,
  groups,
  recents,
  saved,
  tenant,
}: BuildInput): SuggestionItem[] => {
  const term = q.trim()
  if (term === '') {
    return [
      ...recents.map((recent): SuggestionItem => ({
        kind: 'recent',
        value: `recent:${recent}`,
        term: recent,
      })),
      ...saved.map((entry): SuggestionItem => ({
        kind: 'saved',
        value: `saved:${entry.id}`,
        saved: entry,
      })),
    ]
  }

  const networks = tenant ? [] : groups.networks

  return [
    ...groups.categories.map((category): SuggestionItem => ({
      kind: 'category',
      value: `category:${category.slug}`,
      category,
    })),
    ...groups.materials.map((material): SuggestionItem => ({
      kind: 'material',
      value: `material:${material.slug}`,
      material,
    })),
    ...groups.circles.map((circle): SuggestionItem => ({
      kind: 'circle',
      value: `circle:${circle.slug}`,
      circle,
    })),
    ...networks.map((network): SuggestionItem => ({
      kind: 'network',
      value: `network:${network.slug}`,
      network,
    })),
    { kind: 'query', value: QUERY_SUGGESTION_VALUE, term },
  ]
}

/**
 * Where a row leads. Entity rows keep the context of the current search (who and where I
 * search for, presentation) like a submission does, but drop the typed text: the user named a
 * category or a community, not a material. A material opens its quick preview over the
 * results of what is typed. A saved search reopens exactly as saved.
 */
export const suggestionUrl = (
  item: SuggestionItem,
  current: SearchState | null | undefined,
  q: string
): string => {
  const kept = navSearchContext(current)
  switch (item.kind) {
    case 'category':
      return serializeSearchUrl(PoolingRoutes.Search, {
        ...kept,
        cat: [item.category.slug],
      })
    case 'circle':
      return serializeSearchUrl(PoolingRoutes.Search, {
        ...kept,
        in: [`${WHERE_CIRCLE_PREFIX}${item.circle.slug}`],
      })
    case 'network':
      return serializeSearchUrl(PoolingRoutes.Search, {
        ...kept,
        in: [`${WHERE_NETWORK_PREFIX}${item.network.slug}`],
      })
    case 'material':
      return serializeSearchUrl(PoolingRoutes.Search, {
        ...kept,
        q: q.trim(),
        preview: item.material.slug,
      })
    case 'recent':
      return navSearchUrl(item.term, current)
    case 'saved':
      return item.saved.searchUrlQuery
        ? `${PoolingRoutes.Search}?${item.saved.searchUrlQuery}`
        : PoolingRoutes.Search
    case 'query':
      return navSearchUrl(item.term, current)
  }
}

/** The term a row stands for, remembered as a recent search when it is picked. */
export const suggestionTerm = (item: SuggestionItem): string | null =>
  item.kind === 'recent' || item.kind === 'query' ? item.term : null

/**
 * What the field reads once a row is picked. Category, community and network rows drop the
 * typed text from their URL, so the field drops it too: otherwise it would show a search that
 * is not the one displayed, and the next Enter would add it back. The other rows lead to a
 * URL whose `q` the field already follows (or keep what is typed, for a material).
 */
export const draftAfterPick = (item: SuggestionItem, draft: string): string =>
  item.kind === 'category' || item.kind === 'circle' || item.kind === 'network'
    ? ''
    : draft
