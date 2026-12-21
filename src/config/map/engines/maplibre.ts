import 'maplibre-gl/dist/maplibre-gl.css'

import * as maplibregl from 'maplibre-gl'

import { type MapEngine, MapUnsupportedError } from '../engine'
import { MAPLIBRE_LOCALE_KEYS } from '../locale'

/**
 * MapLibre GL JS: needs no account, loads any MapLibre style (`style.ts`).
 *
 * maplibre-gl ships its worker as a module of its own, looked for next to the library's file:
 * once bundled, that is a chunk the worker does not sit beside (a blank map). The worker is
 * MapLibre's own prebuilt file, served same-origin by `app/maplibre-gl-worker.mjs/route.ts`;
 * its version in the URL renews the browser's copy on an upgrade.
 */
maplibregl.setWorkerUrl(`/maplibre-gl-worker.mjs?v=${maplibregl.getVersion()}`)

const engine: MapEngine = {
  provider: 'maplibre',
  available: true,
  gl: maplibregl,
  localeKeys: MAPLIBRE_LOCALE_KEYS,
  // No wordmark to place: MapLibre's terms ask for none.
  createMap: ({ logoPosition: _logoPosition, ...options }) => {
    try {
      return new maplibregl.Map({
        ...options,
        // Added by `useMap`, in the corner asked for.
        attributionControl: false,
      })
    } catch (error) {
      if (error instanceof maplibregl.GPUInitializationError) {
        throw new MapUnsupportedError(error)
      }
      throw error
    }
  },
  clusterLeaves: (source, clusterId, limit, offset) =>
    source.getClusterLeaves(clusterId, limit, offset),
  clusterExpansionZoom: (source, clusterId) =>
    source.getClusterExpansionZoom(clusterId),
}

export default engine
