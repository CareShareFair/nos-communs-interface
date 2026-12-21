import { AROUND_MAP, AROUND_ME, circleAround, parseAround } from '../geoArgs'
import type { SearchState, SearchStatePatch } from '../searchParams'

/**
 * Rules of the distance facet ("Distance" slider and "Around"), pure so they are tested on
 * their own. The facet only writes `around`, `radius` and `bbox`; `geoArgs` turns them into API
 * arguments.
 */

export const RADIUS_MIN_KM = 1
export const RADIUS_MAX_KM = 30

/** Value of the "Around" choice that reveals the address field. */
export const AROUND_ADDRESS = 'address'

/** What can be measured from, for the signed-in user and the page. */
export type DistanceOrigins = {
  /** The circle searched for ("for whom"), when its seat has a position. */
  forCircle: { slug: string; name: string } | null
  /** Names of my communities that have a seat, by slug (a `c:<slug>` of a shared link). */
  seatNames: ReadonlyMap<string, string>
  /** I have a position of my own (my address). */
  me: boolean
  /** The map is shown: its visible area can be searched. */
  map: boolean
}

export type AroundOption =
  | { value: string; kind: 'circle'; name: string }
  | { value: string; kind: 'me' | 'address' | 'map' }

/**
 * The origin when `around` is absent, as the API picks it: the seat of the circle searched for
 * when it has a position, else my own position, else none.
 */
export const defaultAround = (origins: DistanceOrigins): string | null =>
  origins.forCircle
    ? circleAround(origins.forCircle.slug)
    : origins.me
      ? AROUND_ME
      : null

/** The choices of "Around", the URL's own included when it names another community. */
export const aroundOptions = (
  origins: DistanceOrigins,
  aroundParam: string | null
): AroundOption[] => {
  const options: AroundOption[] = []
  if (origins.forCircle) {
    options.push({
      value: circleAround(origins.forCircle.slug),
      kind: 'circle',
      name: origins.forCircle.name,
    })
  }
  const around = parseAround(aroundParam)
  if (around?.kind === 'circle' && around.slug !== origins.forCircle?.slug) {
    options.push({
      value: circleAround(around.slug),
      kind: 'circle',
      name: origins.seatNames.get(around.slug) ?? around.slug,
    })
  }
  if (origins.me) {
    options.push({ value: AROUND_ME, kind: 'me' })
  }
  options.push({ value: AROUND_ADDRESS, kind: 'address' })
  if (origins.map || around?.kind === 'map') {
    options.push({ value: AROUND_MAP, kind: 'map' })
  }

  return options
}

/** The choice shown for the URL's `around` ('' when there is no origin at all). */
export const selectedAround = (
  aroundParam: string | null,
  origins: DistanceOrigins
): string => {
  const around = parseAround(aroundParam)
  switch (around?.kind) {
    case 'circle':
      return circleAround(around.slug)
    case 'me':
      return AROUND_ME
    case 'point':
      return AROUND_ADDRESS
    case 'map':
      return AROUND_MAP
    default:
      return defaultAround(origins) ?? ''
  }
}

/**
 * URL patch of a choice of "Around". The default origin is written as no `around` (the URL
 * stays short and follows a change of "for whom"); leaving the map area drops its bbox. The
 * address and the map area need more than the choice (a place, the map's bounds): null.
 */
export const aroundPatch = (
  value: string,
  state: Pick<SearchState, 'around'>,
  origins: DistanceOrigins
): SearchStatePatch | null => {
  if (value === AROUND_ADDRESS || value === AROUND_MAP) {
    return null
  }
  const patch: SearchStatePatch = {
    around: value === defaultAround(origins) ? null : value,
  }
  if (parseAround(state.around)?.kind === 'map') {
    patch.bbox = null
  }

  return patch
}

/** Whether distances can be measured at all: an origin in the URL, or a default one. */
export const hasOrigin = (
  aroundParam: string | null,
  origins: DistanceOrigins
): boolean =>
  parseAround(aroundParam) !== null || defaultAround(origins) !== null

/** Position of the slider for a radius (no radius: the far end, "any distance"). */
export const sliderRadius = (radius: number | null): number =>
  Math.min(Math.max(radius ?? RADIUS_MAX_KM, RADIUS_MIN_KM), RADIUS_MAX_KM)
