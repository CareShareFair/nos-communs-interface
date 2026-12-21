import {
  AROUND_ME,
  circleAround,
} from '@/components/views/pooling/Search/v2/geoArgs'
import { publishedSinceDay } from '@/components/views/pooling/Search/v2/searchArgs'
import {
  FOR_ME,
  type SearchState,
  serializeSearchUrl,
} from '@/components/views/pooling/Search/v2/searchParams'
import type { SearchHomeNewNearbyQueryVariables } from '@/graphql/api/generated'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'

/**
 * "New near you" of the connected home (US-25): the materials published in the last 30 days
 * within 30 km of where the search is centred. Pure, so the rules are tested on their own.
 */

export const NEARBY_RADIUS_KM = 30
/** Two rows of four on a wide screen, a comfortable swipe on a phone. */
export const NEW_MATERIALS_LIMIT = 8

/**
 * Where "near" is measured from: the seat of the circle searched for, else my own position.
 * The same order as the API's default centre, but explicit, so that "See all" opens the very
 * same search.
 */
export type NearbyOrigin = { kind: 'circle'; slug: string } | { kind: 'me' }

/**
 * The origin of "New near you", null when neither the circle searched for has a seat nor I have
 * a position (the section then falls back to "New in your communities").
 */
export const nearbyOrigin = ({
  forWho,
  seatSlugs,
  hasMyPosition,
}: {
  /** `FOR_ME` or the slug of the circle searched for. */
  forWho: string
  /** Slugs of my communities whose seat has a position. */
  seatSlugs: ReadonlySet<string>
  hasMyPosition: boolean
}): NearbyOrigin | null => {
  if (forWho !== FOR_ME && seatSlugs.has(forWho)) {
    return { kind: 'circle', slug: forWho }
  }

  return hasMyPosition ? { kind: 'me' } : null
}

/** A user's own position is known when both coordinates are numbers. */
export const hasPosition = (
  user: { latitude?: number | null; longitude?: number | null } | null
): boolean =>
  typeof user?.latitude === 'number' && typeof user.longitude === 'number'

/** The search `/pooling` opens for "See all": newest first, added this month, around the origin. */
const nearbySearchState = (
  origin: NearbyOrigin
): Partial<Pick<SearchState, 'sort' | 'new' | 'around' | 'radius'>> => ({
  sort: 'newest',
  new: true,
  around: origin.kind === 'circle' ? circleAround(origin.slug) : AROUND_ME,
  radius: NEARBY_RADIUS_KM,
})

/** `/pooling?sort=newest&new=1&around=me&radius=30` (or `around=c:<slug>`). */
export const newNearbySearchUrl = (origin: NearbyOrigin): string =>
  serializeSearchUrl(PoolingRoutes.Search, nearbySearchState(origin))

/**
 * The quick preview of one of them, over the very search "See all" opens, so that closing it
 * leaves the reader on that list.
 */
export const newNearbyPreviewUrl = (
  origin: NearbyOrigin,
  slug: string
): string =>
  serializeSearchUrl(PoolingRoutes.Search, {
    ...nearbySearchState(origin),
    preview: slug,
  })

/**
 * `searchMaterials` arguments of the section: the same search as "See all" (my own materials
 * hidden, as on the search page), first page only.
 */
export const toNewNearbyVariables = (
  origin: NearbyOrigin,
  now: Date = new Date()
): SearchHomeNewNearbyQueryVariables => ({
  sort: 'newest',
  radiusKm: NEARBY_RADIUS_KM,
  publishedSince: publishedSinceDay(now),
  first: NEW_MATERIALS_LIMIT,
  excludeMine: true,
  ...(origin.kind === 'circle'
    ? { aroundCircleSlug: origin.slug }
    : { center: AROUND_ME }),
})

/**
 * The quick preview of one of the latest materials of my communities, over the search "See
 * all" opens then (`/pooling?sort=newest`).
 */
export const newestPreviewUrl = (slug: string): string =>
  serializeSearchUrl(PoolingRoutes.Search, { sort: 'newest', preview: slug })
