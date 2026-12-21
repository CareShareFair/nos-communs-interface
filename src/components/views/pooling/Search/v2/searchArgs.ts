import type {
  SearchMaterialFacetsV2QueryVariables,
  SearchMaterialsV2QueryVariables,
} from '@/graphql/api/generated'

import { networkIri } from './context/forWho'
import { appliedGeoKeys, toGeoVariables } from './geoArgs'
import {
  type SearchState,
  WHERE_CIRCLE_PREFIX,
  WHERE_NETWORK_PREFIX,
} from './searchParams'

/** Cards per page: 6 rows of 4 on wide screens, 12 of 2 on tablets. */
export const SEARCH_PAGE_SIZE = 24

const uniqueNonEmpty = (values: string[]): string[] =>
  Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)))

/** Circle slugs picked in "where" (`in=c:<slug>`); `all` and networks are not circles. */
export const whereCircleSlugs = (where: string[]): string[] =>
  uniqueNonEmpty(
    where
      .filter((entry) => entry.startsWith(WHERE_CIRCLE_PREFIX))
      .map((entry) => entry.slice(WHERE_CIRCLE_PREFIX.length))
  )

/** Network slugs picked in "where" (`in=n:<slug>`). */
export const whereNetworkSlugs = (where: string[]): string[] =>
  uniqueNonEmpty(
    where
      .filter((entry) => entry.startsWith(WHERE_NETWORK_PREFIX))
      .map((entry) => entry.slice(WHERE_NETWORK_PREFIX.length))
  )

/** Just what `memberCircleSlugs` reads of the signed-in user. */
type MembershipsOwner =
  | {
      circleMemberships?: {
        edges?: ReadonlyArray<{
          node?: {
            status?: string | null
            circle?: { slug?: string | null } | null
          } | null
        } | null> | null
      } | null
    }
  | null
  | undefined

/** Slugs of the circles where the user's membership is active (`ok`, as the API scope). */
export const memberCircleSlugs = (user: MembershipsOwner): Set<string> =>
  new Set(
    (user?.circleMemberships?.edges ?? [])
      .filter((edge) => edge?.node?.status === 'ok')
      .map((edge) => edge?.node?.circle?.slug ?? '')
      .filter(Boolean)
  )

/**
 * The `after` cursor of a page. The API cursor is the base64 of the offset of the last item
 * already seen (`MaterialSearchRanker` decodes `1 + after`), so page 1 sends none.
 */
export const pageCursor = (
  page: number,
  pageSize = SEARCH_PAGE_SIZE
): string | undefined => {
  if (page <= 1) {
    return undefined
  }

  return btoa(String((page - 1) * pageSize - 1))
}

export type SearchVariablesOptions = {
  /** On a dedicated space, its network: every search stays inside it. */
  lockedNetworkSlug?: string | null
  /** Acting for a community or a network: who a material is lent to can narrow the search. */
  actsForACommunity?: boolean
  pageSize?: number
  /** Clock of "added this month" (tests). */
  now?: Date
}

/** "Added this month" looks this far back, as the `addedThisMonth` counter does. */
const ADDED_THIS_MONTH_DAYS = 30

/**
 * `publishedSince` of "added this month": the UTC day 30 days before `now`. A day, not an
 * instant, so the variables (and the queries) stay the same all day long.
 */
export const publishedSinceDay = (now: Date): string =>
  new Date(now.getTime() - ADDED_THIS_MONTH_DAYS * 86_400_000)
    .toISOString()
    .slice(0, 10)

/** URL state the results query reads. */
export type SearchVariablesState = Pick<
  SearchState,
  | 'q'
  | 'in'
  | 'cat'
  | 'page'
  | 'free'
  | 'budget'
  | 'nodeposit'
  | 'photos'
  | 'new'
  | 'hidemine'
  | 'forcommunities'
  | 'formembers'
  | 'comanaged'
  | 'sort'
  | 'around'
  | 'radius'
  | 'bbox'
>

/**
 * URL state → `searchMaterialsV2` variables. Pure, so the URL contract is tested on its own.
 *
 * Only the criteria the API already understands are mapped; the others stay in the URL and
 * are wired by the stories that ship their back end:
 *  - `for` → the per-request context header (`context/useSearchContext`), never a variable;
 *  - `from`/`to`/`qty` → availability indication computed per page (US-22/US-23) — never sent
 *    as `startDate`/`endDate`, which the API documents as a strict filter.
 * Geography (`around`, `radius`, `bbox`) → `center` / `aroundCircleSlug` / `radiusKm` / `bbox`,
 * see `toGeoVariables`.
 * Empty arrays and criteria left at their default are omitted so the API applies its own
 * defaults: my materials are listed unless `hidemine=1` (`excludeMine`); acting for a community
 * or a network, `forcommunities` / `formembers` keep what its communities lend as structures, or
 * to their members (`lentToCommunities` / `lentToMembers`), never sent otherwise. `budget` is in
 * euros per
 * day, `maxDailyCents` in cents; `new` is "published in the last 30 days".
 *
 * `in=c:<slug>` is kept only for circles in `myCircles` (active memberships): acting for
 * oneself, the API takes `circleSlugs` as given — on purpose, the public community page needs
 * it — and would otherwise show the members-only materials of any circle named in a shared or
 * hand-edited URL. When none is left, the default scope applies. This filter stays on the
 * client (US-01 decision). Acting for a circle, named circles only narrow what that circle can
 * borrow.
 *
 * `in=n:<slug>` → `networkIds` as `/networks/<slug>` IRIs, which the API accepts as they are
 * and ignores (reporting them in `contextJson.scope.ignored`) when I am not a member. On a
 * dedicated space, `networkIds` is always the space's network and nothing else.
 */
export const toSearchMaterialsVariables = (
  state: SearchVariablesState,
  myCircles: ReadonlySet<string>,
  {
    lockedNetworkSlug = null,
    actsForACommunity = false,
    pageSize = SEARCH_PAGE_SIZE,
    now = new Date(),
  }: SearchVariablesOptions = {}
): SearchMaterialsV2QueryVariables => {
  const variables: SearchMaterialsV2QueryVariables = {
    searchTerms: state.q.trim(),
    first: pageSize,
  }
  if (state.hidemine) {
    variables.excludeMine = true
  }

  const circleSlugs = whereCircleSlugs(state.in).filter((slug) =>
    myCircles.has(slug)
  )
  if (circleSlugs.length > 0) {
    variables.circleSlugs = circleSlugs
  }

  const networkSlugs = lockedNetworkSlug
    ? [lockedNetworkSlug]
    : whereNetworkSlugs(state.in)
  if (networkSlugs.length > 0) {
    variables.networkIds = networkSlugs.map(networkIri)
  }

  const categoryIds = uniqueNonEmpty(state.cat)
  if (categoryIds.length > 0) {
    variables.categoryIds = categoryIds
  }

  if (state.free) {
    variables.freeOnly = true
  }
  if (state.budget !== null) {
    variables.maxDailyCents = state.budget * 100
  }
  if (state.nodeposit) {
    variables.withoutDeposit = true
  }
  if (state.photos) {
    variables.withPhotos = true
  }
  if (state.new) {
    variables.publishedSince = publishedSinceDay(now)
  }
  if (state.comanaged) {
    variables.coManagedOnly = true
  }
  if (actsForACommunity && state.forcommunities) {
    variables.lentToCommunities = true
  }
  if (actsForACommunity && state.formembers) {
    variables.lentToMembers = true
  }
  if (state.sort !== 'relevance') {
    variables.sort = state.sort
  }
  Object.assign(variables, toGeoVariables(state))

  const after = pageCursor(state.page, pageSize)
  if (after) {
    variables.after = after
  }

  return variables
}

/** Arguments `materialSearchFacets` shares with `searchMaterials`. */
const FACETS_KEYS = [
  'searchTerms',
  'circleSlugs',
  'networkIds',
  'categoryIds',
  'freeOnly',
  'maxDailyCents',
  'withoutDeposit',
  'withPhotos',
  'publishedSince',
  'excludeMine',
  'coManagedOnly',
  'lentToCommunities',
  'lentToMembers',
  'center',
  'aroundCircleSlug',
  'radiusKm',
  'bbox',
] as const satisfies ReadonlyArray<
  keyof SearchMaterialFacetsV2QueryVariables &
    keyof SearchMaterialsV2QueryVariables
>

/**
 * The `materialSearchFacets` arguments of a search: same scope and criteria (the API counts
 * each toggle without itself), no pagination nor sort.
 */
export const toSearchFacetsVariables = (
  variables: SearchMaterialsV2QueryVariables
): SearchMaterialFacetsV2QueryVariables => {
  const facets: Record<string, unknown> = {}
  for (const key of FACETS_KEYS) {
    if (variables[key] !== undefined && variables[key] !== null) {
      facets[key] = variables[key]
    }
  }

  return facets as SearchMaterialFacetsV2QueryVariables
}

/**
 * URL keys whose criterion actually reached the API in `variables`. The others (not wired yet,
 * or dropped like a circle the user is not a member of) did not narrow the results, so the
 * empty state must not offer to relax them.
 */
export const appliedSearchKeys = (
  variables: SearchMaterialsV2QueryVariables,
  { lockedNetworkSlug = null }: SearchVariablesOptions = {}
): Set<keyof SearchState> => {
  const keys = new Set<keyof SearchState>()
  if (variables.searchTerms) {
    keys.add('q')
  }
  // The network of a dedicated space is not a criterion of the URL: it cannot be relaxed.
  if (variables.circleSlugs || (variables.networkIds && !lockedNetworkSlug)) {
    keys.add('in')
  }
  if (variables.categoryIds) {
    keys.add('cat')
  }
  const criteria: Array<[keyof SearchState, boolean]> = [
    ['free', !!variables.freeOnly],
    ['budget', typeof variables.maxDailyCents === 'number'],
    ['nodeposit', !!variables.withoutDeposit],
    ['photos', !!variables.withPhotos],
    ['new', !!variables.publishedSince],
    ['comanaged', !!variables.coManagedOnly],
    ['hidemine', !!variables.excludeMine],
    ['forcommunities', !!variables.lentToCommunities],
    ['formembers', !!variables.lentToMembers],
  ]
  for (const [key, sent] of criteria) {
    if (sent) {
      keys.add(key)
    }
  }
  for (const key of appliedGeoKeys(variables)) {
    keys.add(key)
  }
  if (variables.after) {
    keys.add('page')
  }

  return keys
}
