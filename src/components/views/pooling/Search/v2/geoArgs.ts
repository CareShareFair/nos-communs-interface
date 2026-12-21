import type { SearchMaterialsV2QueryVariables } from '@/graphql/api/generated'

import type { SearchBbox, SearchState } from './searchParams'

/**
 * Geography of the search (`around`, `radius`, `bbox`) and its API arguments (US-19): pure, so
 * the URL contract is tested on its own.
 *
 * `around=` says where distances are measured from:
 *  - absent: the API's default centre — the seat of the circle searched for when it has a
 *    position, else my own position (`contextJson.center`);
 *  - `c:<slug>`: the seat of one of my communities (`aroundCircleSlug`);
 *  - `me`: my own position, even when searching for a circle (`center: "me"`);
 *  - `<lat>,<lng>`: a point, an address picked in the distance facet (`center`);
 *  - `map`: the area of the map (`bbox=`), which then bounds the results instead of the radius.
 */

export const AROUND_ME = 'me'
export const AROUND_MAP = 'map'
export const AROUND_CIRCLE_PREFIX = 'c:'

export type Around =
  | { kind: 'circle'; slug: string }
  | { kind: 'me' }
  | { kind: 'point'; lat: number; lng: number }
  | { kind: 'map' }

const POINT = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/

/** `around=` read as an origin; anything else (malformed, empty) is the default centre. */
export const parseAround = (
  value: string | null | undefined
): Around | null => {
  if (!value) {
    return null
  }
  if (value === AROUND_ME) {
    return { kind: 'me' }
  }
  if (value === AROUND_MAP) {
    return { kind: 'map' }
  }
  if (value.startsWith(AROUND_CIRCLE_PREFIX)) {
    const slug = value.slice(AROUND_CIRCLE_PREFIX.length).trim()

    return slug ? { kind: 'circle', slug } : null
  }
  const match = value.match(POINT)
  if (!match) {
    return null
  }
  const lat = Number(match[1])
  const lng = Number(match[2])

  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180
    ? { kind: 'point', lat, lng }
    : null
}

/**
 * `around=` as the page reads it: the map area needs its bbox. Without one (a saved search,
 * whose bbox is not kept, or an unreadable `bbox=`) it bounds nothing and is the default centre.
 */
export const effectiveAround = (
  state: Pick<SearchState, 'around' | 'bbox'>
): string | null =>
  state.around === AROUND_MAP && state.bbox === null ? null : state.around

/** The search is bounded by the map area (`around=map` with its bbox). */
export const isMapArea = (state: Pick<SearchState, 'around' | 'bbox'>) =>
  state.around === AROUND_MAP && state.bbox !== null

const round = (value: number, decimals: number) =>
  Number(value.toFixed(decimals))

/** `around=` of a point (an address): `lat,lng`, 5 decimals (a metre). */
export const pointAround = (lat: number, lng: number): string =>
  `${round(lat, 5)},${round(lng, 5)}`

/** `around=` of one of my communities' seats. */
export const circleAround = (slug: string): string =>
  `${AROUND_CIRCLE_PREFIX}${slug}`

const DECIMALS = 4
const factor = 10 ** DECIMALS
const floor4 = (value: number) => Math.floor(value * factor) / factor
const ceil4 = (value: number) => Math.ceil(value * factor) / factor
const clampLat = (value: number) => Math.max(-90, Math.min(90, value))

/**
 * The `bbox=` of a map's visible bounds, 4 decimals (~10 m), rounded outwards so that nothing
 * seen at the edges falls out of the area.
 */
export const boundsToBbox = (
  west: number,
  south: number,
  east: number,
  north: number
): SearchBbox => [
  floor4(west),
  clampLat(floor4(south)),
  ceil4(east),
  clampLat(ceil4(north)),
]

export type GeoVariables = Pick<
  SearchMaterialsV2QueryVariables,
  'center' | 'aroundCircleSlug' | 'radiusKm' | 'bbox'
>

/**
 * URL geography → API arguments. With the map area, the results are those of the area (the
 * radius stays in the URL for later but is not sent); otherwise the radius applies around the
 * origin (the API's default centre when `around` is absent, or is the map area without a
 * bbox). A `bbox` without `around=map` is a leftover: not sent.
 */
export const toGeoVariables = (
  state: Pick<SearchState, 'around' | 'radius' | 'bbox'>
): GeoVariables => {
  if (isMapArea(state) && state.bbox) {
    return { bbox: state.bbox.join(',') }
  }
  const around = parseAround(effectiveAround(state))
  const variables: GeoVariables = {}
  if (around?.kind === 'circle') {
    variables.aroundCircleSlug = around.slug
  } else if (around?.kind === 'me') {
    variables.center = AROUND_ME
  } else if (around?.kind === 'point') {
    variables.center = `${around.lat},${around.lng}`
  }
  if (state.radius !== null) {
    variables.radiusKm = state.radius
  }

  return variables
}

/** URL keys whose geography reached the API in `variables`. */
export const appliedGeoKeys = (
  variables: GeoVariables
): Array<keyof SearchState> => {
  const keys: Array<keyof SearchState> = []
  if (variables.center || variables.aroundCircleSlug || variables.bbox) {
    keys.push('around')
  }
  if (typeof variables.radiusKm === 'number') {
    keys.push('radius')
  }
  if (variables.bbox) {
    keys.push('bbox')
  }

  return keys
}

/**
 * URL keys the API received but ignored (`contextJson.scope.ignored`): a radius without any
 * centre, a centre it could not use (no position of mine, a circle without a seat), a bbox the
 * Postgres fallback does not apply. They did not narrow the results.
 */
export const ignoredGeoKeys = (
  ignored: ReadonlyArray<string>
): Set<keyof SearchState> => {
  const keys = new Set<keyof SearchState>()
  for (const value of ignored) {
    if (value === 'radiusKm') {
      keys.add('radius')
    } else if (value === 'bbox') {
      keys.add('bbox')
    } else if (value === 'center' || value.startsWith('aroundCircleSlug:')) {
      keys.add('around')
    }
  }

  return keys
}

/**
 * The `around` the URL should drop because the API could not use it: my position when I have
 * none (`center` ignored), a circle without a seat or that I left. The search then measures
 * from the default centre, which the distance facet shows.
 */
export const rejectedAround = (
  aroundParam: string | null,
  ignored: ReadonlyArray<string>
): boolean => {
  const around = parseAround(aroundParam)
  if (around?.kind === 'circle') {
    return ignored.includes(`aroundCircleSlug:${around.slug}`)
  }
  if (around?.kind === 'me' || around?.kind === 'point') {
    return ignored.includes('center')
  }

  return false
}
