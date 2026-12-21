import type { Map as MapLibreMap, SymbolLayerSpecification } from 'maplibre-gl'

import { styleTextFont } from '@/components/molecules/Map/seats/seatLayers'

/**
 * The source of the results on the map and its canvas layers, both invisible: the pins are
 * HTML markers (`useResultPins`), synced from this source as the map renders.
 */

export const RESULTS_SOURCE = 'search-results'
/** Invisible layer of the results: what goes under the results on the canvas goes under it. */
export const RESULTS_LAYER = 'search-results-anchor'
/**
 * Deepest zoom of the results map (a street). Pins stay grouped up to it: results at one
 * pickup place would otherwise stack into buttons at the same pixel, only the top one
 * clickable. A group that would split only beyond it lists its results (`openCluster`).
 */
export const MAP_MAX_ZOOM = 17
const CLUSTER_MAX_ZOOM = MAP_MAX_ZOOM

/** A clustered GeoJSON source (the engine's native clustering, no extra library) and its layers. */
export const addResultsSource = (map: MapLibreMap) => {
  map.addSource(RESULTS_SOURCE, {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] },
    cluster: true,
    clusterRadius: 48,
    clusterMaxZoom: CLUSTER_MAX_ZOOM,
  })
  // Invisible: it only makes the engine load the source's tiles for `querySourceFeatures`.
  map.addLayer({
    id: RESULTS_LAYER,
    type: 'circle',
    source: RESULTS_SOURCE,
    paint: { 'circle-radius': 0, 'circle-opacity': 0 },
  })
  // Invisible too: it keeps the room of the pins clear of the seat names under them.
  map.addLayer(resultsClaimLayer(RESULTS_SOURCE, styleTextFont(map)))
}

/** Layers then source, unless the map (and its style with it) is already gone. */
export const removeResultsSource = (map: MapLibreMap) => {
  if (!map.getStyle()) {
    return
  }
  for (const id of [RESULTS_CLAIM_LAYER, RESULTS_LAYER]) {
    if (map.getLayer(id)) {
      map.removeLayer(id)
    }
  }
  if (map.getSource(RESULTS_SOURCE)) {
    map.removeSource(RESULTS_SOURCE)
  }
}

/** The room of each pin and group of the results, claimed above everything of the seats. */
export const RESULTS_CLAIM_LAYER = 'search-results-claim'

/**
 * The room of each pin and group of the results, claimed in the engine's placement without
 * drawing anything: the HTML pins are always drawn, so this is always placed, and the layers
 * under it (the names of the seats) give way. The box follows the pin: the short name of its
 * card with a padding for its thumbnail and borders, hanging above the point; a group's count,
 * larger, centred on it like its bubble.
 */
export const resultsClaimLayer = (
  source: string,
  font: string[]
): SymbolLayerSpecification => ({
  id: RESULTS_CLAIM_LAYER,
  type: 'symbol',
  source,
  layout: {
    'text-field': [
      'case',
      ['has', 'point_count'],
      ['to-string', ['get', 'point_count']],
      ['get', 'shortName'],
    ],
    'text-font': font,
    'text-size': ['case', ['has', 'point_count'], 24, 14],
    'text-anchor': ['case', ['has', 'point_count'], 'center', 'bottom'],
    'text-allow-overlap': true,
    'text-ignore-placement': false,
    // Constant (not data-driven): enough for the thumbnail of a card, generous for a bubble.
    'text-padding': 20,
  },
  paint: { 'text-opacity': 0 },
})
