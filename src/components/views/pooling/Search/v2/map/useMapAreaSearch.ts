import type { Map as MapLibreMap } from 'maplibre-gl'
import { useCallback, useEffect, useRef, useState } from 'react'

import { boundsToBbox } from '../geoArgs'
import type { SearchBbox } from '../searchParams'

/**
 * Event data of a camera move the user asked for without touching the map itself (a click on a
 * group of pins zooms in): read on `moveend` like a drag.
 */
export const USER_MOVE = { userMove: true } as const

type MoveEndEvent = { originalEvent?: unknown; userMove?: boolean }

/**
 * The part of the map the user sees as a `bbox=`: the whole canvas but its covered bottom (the
 * mobile sheet), whatever padding a fit left on the camera. Null before the map has a size.
 */
const visibleBbox = (
  map: MapLibreMap,
  coveredBottom: number
): SearchBbox | null => {
  const { clientWidth: width, clientHeight: height } = map.getContainer()
  const bottom = height - coveredBottom
  if (width <= 0 || bottom <= 0) {
    return null
  }
  // Four corners: the extremes hold even if the map was rotated.
  const corners = (
    [
      [0, 0],
      [width, 0],
      [0, bottom],
      [width, bottom],
    ] as const
  ).map(([x, y]) => map.unproject([x, y]))
  const lngs = corners.map((corner) => corner.lng)
  const lats = corners.map((corner) => corner.lat)

  return boundsToBbox(
    Math.min(...lngs),
    Math.min(...lats),
    Math.max(...lngs),
    Math.max(...lats)
  )
}

type Options = {
  map: MapLibreMap | null
  /** The map area searched (`around=map&bbox=`): the map opens on it rather than on France. */
  area: SearchBbox | null
  /** The visible area after each move (the distance facet searches it on demand). */
  onViewport?: (bbox: SearchBbox) => void
  /** Height covered at the bottom of the map (the mobile sheet): not part of the area. */
  coveredBottom?: number
}

export type MapAreaSearch = {
  /** The user moved the map since the results were last placed: offer to search there. */
  moved: boolean
  /** The visible area to search, and the offer withdrawn until the next move. */
  take: () => SearchBbox | null
}

/**
 * "Search this area": after the user moved the map (a drag, a zoom, a click on a group — never
 * a move of the page's own, like a fit on new results), the visible area can become the
 * search's (`around=map&bbox=`). Nothing is searched while the map moves: only on demand.
 */
export const useMapAreaSearch = ({
  map,
  area,
  onViewport,
  coveredBottom = 0,
}: Options): MapAreaSearch => {
  const [moved, setMoved] = useState(false)
  const areaRef = useRef(area)
  areaRef.current = area
  const onViewportRef = useRef(onViewport)
  onViewportRef.current = onViewport
  const openedRef = useRef(false)
  const coveredRef = useRef(coveredBottom)
  coveredRef.current = coveredBottom

  useEffect(() => {
    if (!map) {
      return
    }
    // Once per page (a theme change rebuilds the map where it was looking).
    const opening = areaRef.current
    if (!openedRef.current && opening) {
      map.fitBounds(
        [
          [opening[0], opening[1]],
          [opening[2], opening[3]],
        ],
        {
          duration: 0,
          padding: { top: 0, left: 0, right: 0, bottom: coveredRef.current },
        }
      )
    }
    openedRef.current = true

    const report = () => {
      const bbox = visibleBbox(map, coveredRef.current)
      if (bbox) {
        onViewportRef.current?.(bbox)
      }
    }
    report()
    const onMoveEnd = (event: MoveEndEvent) => {
      setMoved(!!event.originalEvent || !!event.userMove)
      report()
    }
    map.on('moveend', onMoveEnd)

    return () => {
      map.off('moveend', onMoveEnd)
    }
  }, [map])

  const take = useCallback(() => {
    if (!map) {
      return null
    }
    setMoved(false)

    return visibleBbox(map, coveredRef.current)
  }, [map])

  return { moved, take }
}
