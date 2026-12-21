/**
 * Payloads of `materialSearchFacets` (`searchFacetsV2.graphql`), parsed defensively: a
 * malformed or degraded payload reads as "no counters", never as an error.
 */

export type FacetCategory = {
  id: string
  slug: string
  label: string
  parentId: string | null
  count: number
}
export type FacetCircle = { slug: string; name: string; count: number }
export type FacetNetwork = {
  id: string
  slug: string
  name: string
  count: number
}
/**
 * Counters of the on/off criteria, each counted without its own toggle: what turning it on
 * would list (`mine`: what "hide mine" hides). Null when the payload does not carry it.
 */
export type FacetToggles = {
  free: number | null
  withoutDeposit: number | null
  withPhotos: number | null
  /** Published in the last 30 days. */
  addedThisMonth: number | null
  mine: number | null
  coManaged: number | null
  /** Acting for a community or a network: lent as a structure, or to its members. */
  lentToCommunities: number | null
  lentToMembers: number | null
}
export type SearchFacetsData = {
  categories: FacetCategory[]
  circles: FacetCircle[]
  networks: FacetNetwork[]
  toggles: FacetToggles
}

const TOGGLE_KEYS = [
  'free',
  'withoutDeposit',
  'withPhotos',
  'addedThisMonth',
  'mine',
  'coManaged',
  'lentToCommunities',
  'lentToMembers',
] as const satisfies ReadonlyArray<keyof FacetToggles>

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const arrayOf = <T>(value: unknown, isItem: (item: unknown) => item is T) =>
  Array.isArray(value) ? value.filter(isItem) : []

const isNamedCount = (item: unknown): item is FacetCircle =>
  isRecord(item) &&
  typeof item.slug === 'string' &&
  typeof item.name === 'string' &&
  typeof item.count === 'number'

const isFacetNetwork = (item: unknown): item is FacetNetwork =>
  isNamedCount(item) && typeof (item as FacetNetwork).id === 'string'

const isFacetCategory = (item: unknown): item is FacetCategory =>
  isRecord(item) &&
  typeof item.id === 'string' &&
  typeof item.slug === 'string' &&
  typeof item.label === 'string' &&
  typeof item.count === 'number'

const parseJson = (json: string | null | undefined): unknown => {
  if (!json) {
    return null
  }
  try {
    return JSON.parse(json)
  } catch {
    return null
  }
}

const countOf = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null

/** `facetsJson` → typed counters; null when degraded (`"null"`) or malformed. */
export const parseFacetsJson = (
  json: string | null | undefined
): SearchFacetsData | null => {
  const data = parseJson(json)
  if (!isRecord(data)) {
    return null
  }

  return {
    categories: arrayOf(data.categories, isFacetCategory).map((category) => ({
      ...category,
      parentId:
        typeof category.parentId === 'string' ? category.parentId : null,
    })),
    circles: arrayOf(data.circles, isNamedCount),
    networks: arrayOf(data.networks, isFacetNetwork),
    toggles: Object.fromEntries(
      TOGGLE_KEYS.map((key) => [key, countOf(data[key])])
    ) as FacetToggles,
  }
}

/** `contextJson.scope.ignored`: the "where" values the API did not apply. */
export const parseIgnoredScope = (
  json: string | null | undefined
): string[] => {
  const data = parseJson(json)
  const scope = isRecord(data) ? data.scope : null
  const ignored = isRecord(scope) ? scope.ignored : null

  return Array.isArray(ignored)
    ? ignored.filter((value): value is string => typeof value === 'string')
    : []
}

export type SearchCenterSource = 'user' | 'circle' | 'explicit'

/** `contextJson.center`: where the distances of the search are measured from. */
export type SearchCenter = {
  source: SearchCenterSource
  lat: number
  lng: number
  /** The circle whose seat it is (`source: circle`). */
  circleSlug: string | null
}

const CENTER_SOURCES: ReadonlyArray<string> = ['user', 'circle', 'explicit']

/** The centre the API used, null when it knew none (no distance, no radius, no distance sort). */
export const parseSearchCenter = (
  json: string | null | undefined
): SearchCenter | null => {
  const data = parseJson(json)
  const center = isRecord(data) ? data.center : null
  if (
    !isRecord(center) ||
    typeof center.source !== 'string' ||
    !CENTER_SOURCES.includes(center.source) ||
    countOf(center.lat) === null ||
    countOf(center.lng) === null
  ) {
    return null
  }

  return {
    source: center.source as SearchCenterSource,
    lat: center.lat as number,
    lng: center.lng as number,
    circleSlug:
      typeof center.circleSlug === 'string' ? center.circleSlug : null,
  }
}
