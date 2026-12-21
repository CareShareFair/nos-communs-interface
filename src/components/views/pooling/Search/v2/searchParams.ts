import {
  createLoader,
  createParser,
  createSerializer,
  inferParserType,
  parseAsArrayOf,
  parseAsString,
  parseAsStringLiteral,
  useQueryStates,
} from 'nuqs'
import { useCallback } from 'react'

/**
 * The whole search lives in the URL so it can be shared, bookmarked and restored.
 *
 * Every key is short and English (`/pooling?q=barnum&cat=mobilier&in=c:lvc`). Defaults are
 * omitted from the URL (`clearOnDefault`), so `/pooling` is the empty search. Parsers are
 * lenient: a malformed value (hand-edited or stale shared URL) falls back to the default
 * instead of breaking the page.
 *
 * History: what the user would call "a new search" (`q`, `cat`, `in`, or an explicit `page`)
 * pushes an entry so Back returns to the previous results; presentation (`view`, `sort`) and
 * fine-grained filters replace it. The mode is chosen per update (`historyFor`), not per key:
 * nuqs switches a whole flush to `push` as soon as one queued key asks for it, and the
 * `page: null` added by `withPageReset` would then turn every filter change into a push.
 */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** `YYYY-MM-DD`, kept as a string: a `Date` would drift with the browser time zone. */
const parseAsIsoDay = createParser<string>({
  parse: (value) =>
    ISO_DATE.test(value) && !Number.isNaN(Date.parse(value)) ? value : null,
  serialize: (value) => value,
})

/** Largest radius the API applies (`SearchAreaResolver::MAX_RADIUS_KM`). */
export const SEARCH_MAX_RADIUS_KM = 100

const positiveInteger = (min: number, max = Number.POSITIVE_INFINITY) =>
  createParser<number>({
    parse: (value) => {
      if (!/^\d+$/.test(value)) {
        return null
      }
      const parsed = Number.parseInt(value, 10)

      return parsed >= min && parsed <= max ? parsed : null
    },
    serialize: (value) => String(value),
  })

/** Boolean filter written `1` when on and omitted when off (`?free=1`). */
const parseAsFlag = createParser<boolean>({
  parse: (value) => (value === '1' || value === 'true' ? true : null),
  serialize: (value) => (value ? '1' : '0'),
})

export type SearchBbox = [
  west: number,
  south: number,
  east: number,
  north: number,
]

/** Map area `west,south,east,north` in WGS84 degrees. */
const parseAsBbox = createParser<SearchBbox>({
  parse: (value) => {
    const parts = value.split(',').map((part) => Number(part))
    if (parts.length !== 4 || parts.some((part) => !Number.isFinite(part))) {
      return null
    }
    const [west, south, east, north] = parts
    if (south < -90 || north > 90 || south > north) {
      return null
    }

    return [west, south, east, north]
  },
  serialize: (value) => value.join(','),
  eq: (a, b) => a.length === b.length && a.every((v, i) => v === b[i]),
})

/** `all` is the explicit "everything I can access" scope. */
export const WHERE_ALL = 'all'
/** `in` entries: `c:<circle slug>` or `n:<network slug>`. */
export const WHERE_CIRCLE_PREFIX = 'c:'
export const WHERE_NETWORK_PREFIX = 'n:'

const parseAsWhere = createParser<string>({
  parse: (value) => {
    if (value === WHERE_ALL) {
      return value
    }
    const isScoped =
      value.startsWith(WHERE_CIRCLE_PREFIX) ||
      value.startsWith(WHERE_NETWORK_PREFIX)

    return isScoped && value.length > 2 ? value : null
  },
  serialize: (value) => value,
})

/**
 * `for=me` books (and, before COM-269, searched) as myself; any other value is the slug of a
 * circle I administer. The material page still reads it (`bookingDeepLink`).
 */
export const FOR_ME = 'me'

export const SEARCH_SORTS = [
  'relevance',
  'price',
  'newest',
  'stock',
  'distance',
] as const
export type SearchSort = (typeof SEARCH_SORTS)[number]

/** How the results are laid out: rows in columns, or rows beside a map of their pickup places. */
export const SEARCH_VIEWS = ['grid', 'map'] as const
export type SearchView = (typeof SEARCH_VIEWS)[number]

/**
 * Views of earlier URLs (bookmarks, shared links, saved searches): the list became the grid
 * and the mixed list + map became the map view. Read as their successor, then rewritten in
 * place (`useLegacyViewRedirect`).
 */
export const LEGACY_VIEWS: Readonly<Record<string, SearchView>> = {
  list: 'grid',
  mixed: 'map',
}

/** `view=`: a current view, or a legacy one read as its successor. */
const parseAsSearchView = createParser<SearchView>({
  parse: (value) =>
    (SEARCH_VIEWS as ReadonlyArray<string>).includes(value)
      ? (value as SearchView)
      : // Own keys only: `toString` or `constructor` are not views.
        Object.hasOwn(LEGACY_VIEWS, value)
        ? LEGACY_VIEWS[value]
        : null,
  serialize: (value) => value,
})

export const searchParamsParsers = {
  q: parseAsString.withDefault(''),
  /**
   * "For whom" of the searches of before COM-269, still found in shared and notification
   * links: read so the page can drop it in place (`useLegacyForRemoval`), never applied — the
   * search is made in the app's global context.
   */
  for: parseAsString,
  in: parseAsArrayOf(parseAsWhere).withDefault([]),
  cat: parseAsArrayOf(parseAsString).withDefault([]),
  from: parseAsIsoDay,
  to: parseAsIsoDay,
  qty: positiveInteger(1),
  // The API would cap a larger radius without saying so: like a saved search, it is dropped,
  // so the page never states a radius other than the one applied.
  radius: positiveInteger(1, SEARCH_MAX_RADIUS_KM),
  around: parseAsString,
  bbox: parseAsBbox,
  free: parseAsFlag.withDefault(false),
  budget: positiveInteger(0),
  /** Hides my materials (mine, and my communities'): they are listed by default. */
  hidemine: parseAsFlag.withDefault(false),
  comanaged: parseAsFlag.withDefault(false),
  /**
   * Acting for a community or a network: only what its communities lend as structures, or to
   * their members. Ignored acting for oneself.
   */
  forcommunities: parseAsFlag.withDefault(false),
  formembers: parseAsFlag.withDefault(false),
  nodeposit: parseAsFlag.withDefault(false),
  photos: parseAsFlag.withDefault(false),
  new: parseAsFlag.withDefault(false),
  sort: parseAsStringLiteral(SEARCH_SORTS).withDefault('relevance'),
  view: parseAsSearchView.withDefault('grid'),
  page: positiveInteger(1).withDefault(1),
  preview: parseAsString,
  /** Slug of a result to put forward (a saved-search notification opens its material). */
  highlight: parseAsString,
}

export type SearchState = inferParserType<typeof searchParamsParsers>
export type SearchStatePatch = Partial<{
  [K in keyof SearchState]: SearchState[K] | null
}>

/**
 * Build a search URL from a partial state, e.g.
 * `serializeSearchUrl('/pooling', { cat: ['mobilier'] })` → `/pooling?cat=mobilier`.
 * Used wherever a link opens a search (home, alerts, sharing).
 */
export const serializeSearchUrl = createSerializer(searchParamsParsers)

/** Parse a search from any URL / `URLSearchParams` outside React (tests, alert links). */
export const loadSearchParams = createLoader(searchParamsParsers)

/**
 * Keys whose change keeps the current page (everything else restarts at page 1). The dates and
 * the quantity do not change the results, only what each one says of its availability.
 */
const PAGE_KEEPING_KEYS: ReadonlyArray<keyof SearchState> = [
  'page',
  'view',
  'preview',
  'highlight',
  'from',
  'to',
  'qty',
]

/**
 * Add `page: null` (back to page 1) when `patch` changes the result set, unless it sets the
 * page itself.
 */
export const withPageReset = (patch: SearchStatePatch): SearchStatePatch => {
  if ('page' in patch) {
    return patch
  }
  const changesResults = Object.keys(patch).some(
    (key) => !PAGE_KEEPING_KEYS.includes(key as keyof SearchState)
  )

  return changesResults ? { ...patch, page: null } : patch
}

/** Keys whose change is "a new search": Back must return to the previous results. */
const NEW_SEARCH_KEYS: ReadonlyArray<keyof SearchState> = [
  'q',
  'cat',
  'in',
  'page',
]

/**
 * History mode of an update, decided on the patch the caller wrote (before `withPageReset`):
 * `push` when it sets a new-search key, `replace` otherwise.
 */
export const historyFor = (patch: SearchStatePatch): 'push' | 'replace' =>
  Object.keys(patch).some((key) =>
    NEW_SEARCH_KEYS.includes(key as keyof SearchState)
  )
    ? 'push'
    : 'replace'

export type SearchUpdateOptions = {
  /** Overrides `historyFor`, e.g. `replace` for a correction the user did not ask for. */
  history?: 'push' | 'replace'
}

/**
 * The search state of the current URL plus a setter that restarts pagination whenever the
 * result set changes (any key but `page`, `view`, `preview`, `highlight` and the dates and quantity) and picks the history mode
 * from the patch (`historyFor`) unless told otherwise.
 */
export const useSearchParamsV2 = () => {
  const [state, setState] = useQueryStates(searchParamsParsers)

  const update = useCallback(
    (patch: SearchStatePatch, options: SearchUpdateOptions = {}) =>
      setState(withPageReset(patch), {
        history: options.history ?? historyFor(patch),
      }),
    [setState]
  )

  return [state, update] as const
}
