import { useCallback } from 'react'

import { useTracking } from '@/hooks/useTracking'

import { whereCircleSlugs, whereNetworkSlugs } from './searchArgs'
import {
  searchParamsParsers,
  type SearchState,
  type SearchView,
} from './searchParams'

/**
 * Search telemetry (PostHog). The event names and the legacy properties of the old search
 * (`search_terms`, `search_type`, `results_count`, `total_count`, `has_alert`, `error_message`)
 * are kept so existing insights keep working across the flag.
 *
 * Old-versus-new comparisons must break down by `search_version` (absent on the old events)
 * and `has_query`: the old search only reported `search_performed` for a typed query, the new
 * one also for a search narrowed by filters alone (never for the bare listing of `/pooling`).
 * `search_results_loaded` and `search_error` keep the old meaning: one per response, bare
 * listing included.
 *
 * No personal data: no user, circle or network identifier is ever sent — the "where" scope is
 * reduced to counts. Only the typed query is forwarded, as
 * the old search did, because the "no result" queries are what the catalogue is missing.
 */

type Primitive = string | number | boolean | null | undefined

/** Criteria that narrow the result set (presentation keys are reported separately). */
const FILTER_KEYS = [
  'in',
  'cat',
  'from',
  'to',
  'qty',
  'radius',
  'around',
  'bbox',
  'free',
  'budget',
  'hidemine',
  'forcommunities',
  'formembers',
  'comanaged',
  'nodeposit',
  'photos',
  'new',
] as const satisfies ReadonlyArray<keyof SearchState>

export type SearchFilterKey = (typeof FILTER_KEYS)[number]

const isActive = (value: unknown): boolean =>
  Array.isArray(value)
    ? value.length > 0
    : value !== null && value !== undefined && value !== false

/** Keys of the filters currently narrowing the search, in URL order. */
export const activeFilterKeys = (state: SearchState): SearchFilterKey[] =>
  FILTER_KEYS.filter((key) => isActive(state[key]))

export type SearchSummary = {
  search_type: 'materials'
  search_version: 'v2'
  user_authenticated: true
  new_search_flag: boolean
  search_terms: string
  has_query: boolean
  filters: string
  filter_count: number
  category_count: number
  where_circle_count: number
  where_network_count: number
  view: SearchView
  sort: SearchState['sort']
  page: number
}

/** Telemetry-safe description of a search (see the file comment for what is left out). */
export const describeSearch = (
  state: SearchState,
  newSearchFlag = true
): SearchSummary => {
  const filters = activeFilterKeys(state)
  const searchTerms = state.q.trim()

  return {
    search_type: 'materials',
    search_version: 'v2',
    user_authenticated: true,
    new_search_flag: newSearchFlag,
    search_terms: searchTerms,
    has_query: searchTerms !== '',
    filters: filters.join(','),
    filter_count: filters.length,
    category_count: state.cat.length,
    where_circle_count: whereCircleSlugs(state.in).length,
    where_network_count: whereNetworkSlugs(state.in).length,
    view: state.view,
    sort: state.sort,
    page: state.page,
  }
}

/**
 * Whether a search is worth a `search_performed`: a query or a filter. The bare listing of
 * `/pooling` (every load of the page, every context change) is not a search.
 */
export const isActualSearch = (
  summary: Pick<SearchSummary, 'has_query' | 'filter_count'>
): boolean => summary.has_query || summary.filter_count > 0

export type SearchEventProperties = {
  search_performed: SearchSummary
  search_results_loaded: SearchSummary & {
    results_count: number
    total_count: number
    duration_ms: number
    has_alert: boolean
  }
  search_error: SearchSummary & { error_message: string }
  search_filter_applied: {
    filter: SearchFilterKey
    action: 'added' | 'removed' | 'changed'
    filter_count: number
  }
  search_view_changed: { from: SearchView; to: SearchView }
  search_map_area_searched: { results_count?: number }
  search_preview_opened: { position?: number; source: 'card' | 'map' | 'url' }
  search_combination_viewed: { lender_count: number; fully_covered: boolean }
  search_batch_booked: {
    line_count: number
    success_count: number
    failure_count: number
  }
  search_saved: {
    alert_enabled: boolean
    filter_count: number
    source: 'toolbar' | 'empty_state' | 'stock_need'
  }
  search_shared: { filter_count: number }
}

export type SearchEventName = keyof SearchEventProperties

type SearchEvent = {
  [E in SearchEventName]: { event: E; properties: SearchEventProperties[E] }
}[SearchEventName]

/**
 * Events emitted when `patch` is applied to `state`: one `search_filter_applied` per filter
 * that actually changes, and `search_view_changed` when the view does.
 */
export const searchPatchEvents = (
  state: SearchState,
  patch: Partial<Record<keyof SearchState, unknown>>
): SearchEvent[] => {
  const next = { ...state } as Record<keyof SearchState, unknown>
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined) {
      next[key as keyof SearchState] = value
    }
  }
  const nextFilterCount = FILTER_KEYS.filter((key) =>
    isActive(next[key])
  ).length

  const events: SearchEvent[] = []
  for (const key of FILTER_KEYS) {
    if (!(key in patch)) {
      continue
    }
    const before = isActive(state[key])
    const after = isActive(next[key])
    if (!before && !after) {
      continue
    }
    if (
      before &&
      after &&
      JSON.stringify(state[key]) === JSON.stringify(next[key])
    ) {
      continue
    }
    events.push({
      event: 'search_filter_applied',
      properties: {
        filter: key,
        action: !before ? 'added' : !after ? 'removed' : 'changed',
        filter_count: nextFilterCount,
      },
    })
  }

  // `null` resets the view to its default.
  const nextView = (patch.view ??
    searchParamsParsers.view.defaultValue) as SearchView
  if ('view' in patch && patch.view !== undefined && nextView !== state.view) {
    events.push({
      event: 'search_view_changed',
      properties: { from: state.view, to: nextView },
    })
  }

  return events
}

/** Typed capture of the search events. */
export const useSearchTracking = () => {
  const { captureEvent } = useTracking()

  return useCallback(
    <E extends SearchEventName>(
      event: E,
      properties: SearchEventProperties[E]
    ) => captureEvent(event, properties as Record<string, Primitive>),
    [captureEvent]
  )
}
