import type { Map as MapLibreMap, Marker } from 'maplibre-gl'
import { useEffect } from 'react'

import { PIN_CLASS } from './pinElements'
import { applyPointed, applyPointedAll, markerElements } from './pointedMarkers'
import type { HoverStore } from './useHoverSync'

/**
 * The selected and the pointed-at result on the markers of `useResultPins` (`markers`, the
 * live map of its markers by id): plain DOM work, without a render of the map.
 */
export const usePointedMarkers = (
  map: MapLibreMap | null,
  markers: ReadonlyMap<string, Marker>,
  selectedSlug: string | null,
  hover: HoverStore | null
) => {
  // The selected result: its pins stand out (and stay above their neighbours).
  useEffect(() => {
    markers.forEach((marker) => {
      const element = marker.getElement()
      if (!element.classList.contains(PIN_CLASS)) {
        return
      }
      element.dataset.selected = String(element.dataset.slug === selectedSlug)
      applyPointed(element, hover?.get().slug ?? null)
    })
  }, [markers, selectedSlug, hover])

  // The result pointed at in the list or on the map: all its pins (one per pickup place), or
  // the groups holding them, stand out and the other markers step back (`POINTING_ATTRIBUTE`
  // on the map's container).
  useEffect(() => {
    if (!hover || !map) {
      return
    }

    return hover.subscribe(() =>
      applyPointedAll(
        map.getContainer(),
        markerElements(markers),
        hover.get().slug
      )
    )
  }, [map, markers, hover])
}
