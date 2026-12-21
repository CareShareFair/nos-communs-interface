import {
  type SearchState,
  serializeSearchUrl,
} from '@/components/views/pooling/Search/v2/searchParams'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'

/**
 * What a new term typed in the nav keeps from the current search: where I search, the
 * categories and how results are presented. A legacy `for` is never carried over: the search
 * runs in the app's global context (COM-269). Fine-grained filters (dates, budget,
 * radius…) and the preview are dropped, and pagination restarts at page 1.
 */
const KEPT_KEYS = ['in', 'cat', 'sort', 'view'] as const

/**
 * URL of the search started from the nav field. `current` is the search being displayed
 * (only when the user is on the search page): its context is kept; elsewhere the term
 * alone opens the search. Built with the nuqs serializer so `&`, `#` and `+` are encoded.
 */
export const navSearchUrl = (
  terms: string,
  current?: SearchState | null
): string =>
  serializeSearchUrl(PoolingRoutes.Search, {
    ...navSearchContext(current),
    q: terms.trim(),
  })

/**
 * The part of the current search a nav action keeps (see `KEPT_KEYS`); empty outside the
 * search page. Shared by the free-text submission and the suggestions of the nav field.
 */
export const navSearchContext = (
  current?: SearchState | null
): Pick<SearchState, (typeof KEPT_KEYS)[number]> | Record<string, never> =>
  current
    ? (Object.fromEntries(KEPT_KEYS.map((key) => [key, current[key]])) as Pick<
        SearchState,
        (typeof KEPT_KEYS)[number]
      >)
    : {}
