import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { useAuth } from '@/auth/useAuth'

import type { SearchContextState } from './context/useSearchContext'
import type { DistanceOrigins } from './facets/distanceFacet'
import {
  AROUND_MAP,
  effectiveAround,
  ignoredGeoKeys,
  rejectedAround,
} from './geoArgs'
import { useCircleSeats } from './map/useCircleSeats'
import type { SearchBbox, SearchState } from './searchParams'
import { useSearchTracking } from './tracking'
import type { SearchFacetsResult } from './useSearchFacets'
import type { SearchResults } from './useSearchResults'
import type { UpdateSearch } from './useTrackedSearchParams'

export type SearchGeo = {
  /** What distances can be measured from (the distance facet's choices). */
  origins: DistanceOrigins
  /** Makes `bbox` the search's area (`around=map`), from the map's button or the facet. */
  searchArea: (bbox: SearchBbox) => void
  /** The map's visible area after its last move, null while no map is shown. */
  visibleArea: () => SearchBbox | null
  /** The map reported its visible area at least once (render state: it can be searched). */
  hasViewport: boolean
  /** Fed by the map after each move. */
  onViewport: (bbox: SearchBbox) => void
  /** `around` before the map area was searched: removing its chip goes back to it. */
  previousAround: string | null
  /** The URL keys the API received, minus the geography it ignored. */
  applied: ReadonlySet<keyof SearchState>
  /** Bbox of a map area search waiting for its results (telemetry). */
  pendingAreaRef: { current: string | null }
}

/**
 * The geography of the page: origins of the distance facet, the map area ("Search this area")
 * and what it replaces, and the URL fixed when the API cannot use an origin (my position when I
 * have none, a community without a seat): the search then measures from the default centre.
 */
export const useSearchGeo = (
  state: SearchState,
  updateSearch: UpdateSearch,
  { contextCircle }: Pick<SearchContextState, 'contextCircle'>,
  facets: Pick<SearchFacetsResult, 'ignored'>,
  applied: ReadonlySet<keyof SearchState>
): SearchGeo => {
  const { user } = useAuth()
  const seats = useCircleSeats()
  const hasMyPosition =
    typeof user?.latitude === 'number' && typeof user.longitude === 'number'
  const mapShown = state.view === 'map'

  const origins = useMemo<DistanceOrigins>(() => {
    const seatNames = new Map(
      seats.flatMap((seat) => (seat.slug ? [[seat.slug, seat.name]] : []))
    ) as Map<string, string>
    const slug = contextCircle?.slug ?? null
    const forName = slug ? seatNames.get(slug) : undefined

    return {
      forCircle: slug && forName ? { slug, name: forName } : null,
      seatNames,
      me: hasMyPosition,
      map: mapShown,
    }
  }, [seats, contextCircle, hasMyPosition, mapShown])

  const [previousAround, setPreviousAround] = useState<string | null>(null)
  const pendingAreaRef = useRef<string | null>(null)
  const latest = useRef({ state, updateSearch })
  latest.current = { state, updateSearch }

  const searchArea = useCallback((bbox: SearchBbox) => {
    const { state: current, updateSearch: update } = latest.current
    if (current.around !== AROUND_MAP) {
      setPreviousAround(current.around)
    }
    pendingAreaRef.current = bbox.join(',')
    update({ around: AROUND_MAP, bbox })
  }, [])

  // The bbox is read on demand (a ref: each move would re-render the page); whether there is
  // one is state, so the facet offers the map area as soon as the lazily loaded map is ready.
  const viewportRef = useRef<SearchBbox | null>(null)
  const [hasViewport, setHasViewport] = useState(false)
  const onViewport = useCallback((bbox: SearchBbox) => {
    viewportRef.current = bbox
    setHasViewport(true)
  }, [])
  useEffect(() => {
    if (!mapShown) {
      viewportRef.current = null
      setHasViewport(false)
    }
  }, [mapShown])
  const visibleArea = useCallback(() => viewportRef.current, [])

  // An origin the API could not use leaves the URL (no toast: the facet shows the default), as
  // does a map area without its bbox (a reopened saved search): it bounds nothing.
  const rejected =
    rejectedAround(state.around, facets.ignored) ||
    (state.around === AROUND_MAP && effectiveAround(state) === null)
  useEffect(() => {
    if (rejected) {
      latest.current.updateSearch({ around: null }, { correction: true })
    }
  }, [rejected])

  const ignoredKey = facets.ignored.join('\n')
  const shownApplied = useMemo(() => {
    const ignored = ignoredGeoKeys(ignoredKey ? ignoredKey.split('\n') : [])
    if (ignored.size === 0) {
      return applied
    }

    return new Set([...applied].filter((key) => !ignored.has(key)))
  }, [applied, ignoredKey])

  return {
    origins,
    searchArea,
    visibleArea,
    hasViewport,
    onViewport,
    previousAround,
    applied: shownApplied,
    pendingAreaRef,
  }
}

/**
 * `search_map_area_searched` once the results of the searched area are in, with their count.
 */
export const useMapAreaTracking = (
  { pendingAreaRef }: Pick<SearchGeo, 'pendingAreaRef'>,
  state: Pick<SearchState, 'around' | 'bbox'>,
  { status, totalCount }: Pick<SearchResults, 'status' | 'totalCount'>
) => {
  const track = useSearchTracking()
  const bboxKey = state.around === AROUND_MAP ? state.bbox?.join(',') : null

  useEffect(() => {
    const pending = pendingAreaRef.current
    if (!pending || pending !== bboxKey || status === 'loading') {
      return
    }
    pendingAreaRef.current = null
    track('search_map_area_searched', {
      results_count: status === 'error' ? undefined : totalCount,
    })
  }, [pendingAreaRef, bboxKey, status, totalCount, track])
}
