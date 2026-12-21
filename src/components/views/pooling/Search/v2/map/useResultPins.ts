import type {
  GeoJSONSource,
  Map as MapLibreMap,
  Marker,
  Popup,
} from 'maplibre-gl'
import { useEffect, useRef } from 'react'

import { mapEngine } from '@/config/map/engine'

import { openCluster } from './clusterClick'
import { clusterMarkerElement } from './clusterMarker'
import {
  featuresBounds,
  type ResultPinCollection,
  type ResultPinProperties,
  resultSetKey,
} from './hitsToGeoJson'
import { watchPinDensity } from './pinDensity'
import { placePinEdges } from './pinEdges'
import { pinElement } from './pinElements'
import {
  applyPointed,
  markerElements,
  POINTING_ATTRIBUTE,
  removeMarker,
  syncPointing,
} from './pointedMarkers'
import {
  addResultsSource,
  MAP_MAX_ZOOM,
  removeResultsSource,
  RESULTS_LAYER,
  RESULTS_SOURCE,
} from './resultsSource'
import type { HoverStore } from './useHoverSync'
import { usePointedMarkers } from './usePointedMarkers'

export { MAP_MAX_ZOOM, RESULTS_LAYER, RESULTS_SOURCE }
/**
 * Room kept at the edges by a fit: a pin's card hangs above its point and, near a side, is
 * laid from its point inwards (`pinEdges.ts`), so a fitted pin only needs its thumbnail's
 * half (~24 px) clear beside it, and its height (~56 px) above it.
 */
const FIT_PADDING = 80

export type FitPadding = {
  top: number
  bottom: number
  left: number
  right: number
}
const FIT_MAX_ZOOM = 14
/** Fitted key while the map follows the user (`around=map`): any result set refits after. */
const FOLLOWING_USER = '\u0000following-user'

type Options = {
  map: MapLibreMap | null
  pins: ResultPinCollection
  /** Pins of the selected result (its preview is open) stand out. */
  selectedSlug: string | null
  /** Refit on each new result set; false when the results follow the map (`around=map`). */
  fitToResults: boolean
  /** Space kept clear around the results when fitting (a sheet over the bottom of the map). */
  fitPadding?: FitPadding
  onOpen: (slug: string, trigger: HTMLElement, rank: number) => void
  /** "3 results here": the name of a group (`clusterMarker.ts` counts its results). */
  clusterLabel: (count: number) => string
  /** "3 materials at this pickup place": the popup of pins that never split. */
  placeLabel: (count: number) => string
  /** "Close the list": the close button of that popup. */
  closeLabel: string
  motion: (duration: number) => number
  /** The result pointed at in the list or on the map (`useHoverSync`). */
  hover?: HoverStore | null
}

/**
 * The results on the map: a clustered GeoJSON source (`resultsSource.ts`) drawn as HTML buttons — the pins and the cluster bubbles are focusable and named,
 * which a canvas layer cannot be. The engine's "HTML clusters" pattern: after each render the
 * features of the source in view become markers, kept by id so a pan does not rebuild them.
 * A click on a cluster zooms in on it (or lists its pins when they share a pickup place), a
 * click on a pin opens the result.
 */
export const useResultPins = ({
  map,
  pins,
  selectedSlug,
  fitToResults,
  fitPadding,
  onOpen,
  clusterLabel,
  placeLabel,
  closeLabel,
  motion,
  hover = null,
}: Options) => {
  const markersRef = useRef(new Map<string, Marker>())
  const fittedKeyRef = useRef<string | null>(null)
  // Read by marker handlers created long before: always the latest callbacks.
  const handlers = {
    onOpen,
    clusterLabel,
    placeLabel,
    closeLabel,
    motion,
    hover,
  }
  const handlersRef = useRef(handlers)
  handlersRef.current = handlers
  // The list of a group of pins sharing a place, while open.
  const popupRef = useRef<Popup | null>(null)
  const paddingRef = useRef(fitPadding ?? FIT_PADDING)
  paddingRef.current = fitPadding ?? FIT_PADDING
  const selectedRef = useRef(selectedSlug)
  selectedRef.current = selectedSlug

  // Source, layers and the markers loop, once per map instance.
  useEffect(() => {
    if (!map) {
      return
    }
    const markers = markersRef.current
    addResultsSource(map)

    const onCluster = (
      clusterId: number,
      center: [number, number],
      trigger: HTMLElement
    ) => {
      const source = map.getSource<GeoJSONSource>(RESULTS_SOURCE)
      if (source) {
        const padding = paddingRef.current
        openCluster({
          map,
          source,
          clusterId,
          center,
          trigger,
          ...handlersRef.current,
          insets:
            typeof padding === 'number'
              ? { top: padding, bottom: padding }
              : padding,
          onPopup: (popup) => {
            popupRef.current?.remove()
            popupRef.current = popup
          },
        })
      }
    }

    const openPin = (pin: ResultPinProperties, button: HTMLElement) =>
      handlersRef.current.onOpen(pin.slug, button, Number(pin.rank))
    const pointAt = ({ slug }: ResultPinProperties) => ({
      enter: () => handlersRef.current.hover?.enter(slug, 'map'),
      leave: () => handlersRef.current.hover?.leave(slug),
    })

    const currentSlug = () => handlersRef.current.hover?.get().slug ?? null

    const syncMarkers = () => {
      if (
        !map.getSource(RESULTS_SOURCE) ||
        !map.isSourceLoaded(RESULTS_SOURCE)
      ) {
        return
      }
      const seen = new Set<string>()
      const added: Marker[] = []
      for (const feature of map.querySourceFeatures(RESULTS_SOURCE)) {
        if (feature.geometry.type !== 'Point') {
          continue
        }
        const coordinates = feature.geometry.coordinates as [number, number]
        const properties = feature.properties ?? {}
        const clusterId = properties.cluster_id as number | undefined
        const key =
          clusterId !== undefined
            ? `cluster:${clusterId}`
            : String((properties as ResultPinProperties).id)
        if (seen.has(key)) {
          continue
        }
        seen.add(key)
        if (markers.has(key)) {
          continue
        }
        const pin = properties as ResultPinProperties
        const element =
          clusterId !== undefined
            ? clusterMarkerElement({
                source: map.getSource<GeoJSONSource>(RESULTS_SOURCE),
                clusterId,
                count: Number(properties.point_count),
                label: (count) => handlersRef.current.clusterLabel(count),
                onClick: (button) => onCluster(clusterId, coordinates, button),
                currentSlug,
                onLoaded: () =>
                  syncPointing(map.getContainer(), markerElements(markers)),
              })
            : pinElement(pin, (button) => openPin(pin, button), pointAt(pin))
        if (clusterId === undefined) {
          element.dataset.selected = String(pin.slug === selectedRef.current)
        }
        applyPointed(element, currentSlug())
        const marker = new (mapEngine().gl.Marker)({
          element,
          anchor: clusterId === undefined ? 'bottom' : 'center',
        })
          .setLngLat(coordinates)
          .addTo(map)
        markers.set(key, marker)
        added.push(marker)
      }
      let removed = false
      for (const [key, marker] of markers) {
        if (!seen.has(key)) {
          removeMarker(marker, handlersRef.current.hover)
          markers.delete(key)
          removed = true
        }
      }
      if (added.length > 0 || removed) {
        syncPointing(map.getContainer(), markerElements(markers))
      }
      // A new pin near a side of the map is laid inwards from the start.
      placePinEdges(map, added)
    }
    // The points travel with the map: the pins near a side follow (`pinEdges.ts`).
    const placeEdges = () => placePinEdges(map, markers.values())

    map.on('render', syncMarkers)
    map.on('move', placeEdges)
    // Zoomed out, the pins fold to their thumbnails (`pinStyles.ts`).
    const unwatchDensity = watchPinDensity(map)

    return () => {
      map.off('render', syncMarkers)
      map.off('move', placeEdges)
      unwatchDensity()
      delete map.getContainer().dataset[POINTING_ATTRIBUTE]
      popupRef.current?.remove()
      markers.forEach((marker) => marker.remove())
      markers.clear()
      fittedKeyRef.current = null
      removeResultsSource(map)
    }
  }, [map])

  // New results: new data (markers rebuilt from it), and the camera on them.
  useEffect(() => {
    if (!map) {
      return
    }
    map.getSource<GeoJSONSource>(RESULTS_SOURCE)?.setData(pins)
    markersRef.current.forEach((marker) =>
      removeMarker(marker, handlersRef.current.hover)
    )
    markersRef.current.clear()
    popupRef.current?.remove()

    if (!fitToResults) {
      // Back from the map area (its chip removed), the results are fitted again.
      if (fittedKeyRef.current !== null) {
        fittedKeyRef.current = FOLLOWING_USER
      }
      return
    }
    const key = resultSetKey(pins)
    const bounds = featuresBounds(pins)
    if (!bounds || key === fittedKeyRef.current) {
      return
    }
    const firstFit = fittedKeyRef.current === null
    fittedKeyRef.current = key
    map.fitBounds(bounds, {
      // Read, not a dependency: a new padding alone must not refit.
      padding: paddingRef.current,
      maxZoom: FIT_MAX_ZOOM,
      duration: firstFit ? 0 : motion(600),
    })
  }, [map, pins, fitToResults, motion])

  usePointedMarkers(map, markersRef.current, selectedSlug, hover)
}
