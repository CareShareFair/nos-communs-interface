import 'mapbox-gl/dist/mapbox-gl.css'

import type { GeoJSONSource as MapboxGeoJSONSource } from 'mapbox-gl'
import mapboxgl from 'mapbox-gl/dist/mapbox-gl-csp.js'
import type { Map as EngineMap } from 'maplibre-gl'

import { env } from '@/config/env'

import { type MapEngine, type MapLibrary, MapUnsupportedError } from '../engine'
import { MAPBOX_LOCALE_KEYS } from '../locale'

/**
 * Mapbox GL JS: needs an account token (`MAPBOX_ACCESS_TOKEN`), loads `mapbox://` styles.
 *
 * It is the library MapLibre was forked from, and still has its API for all the app uses
 * but what is adapted here: the token, its globe (flat here), its wordmark, its clusters
 * read through callbacks. Its classes are given as MapLibre's, which the app is typed
 * against: that is this file's claim, checked by the e2e suite run with this engine.
 *
 * It is Mapbox's CSP build, which leaves its web worker out of the bundle: the bundler would
 * transpile that worker's inline code with helpers missing from the worker's scope (a blank
 * map). The worker is Mapbox's own prebuilt file, served same-origin by
 * `app/mapbox-gl-csp-worker.js/route.ts`; its version in the URL renews the browser's copy on
 * an upgrade. See https://docs.mapbox.com/mapbox-gl-js/guides/install/#csp-directives
 */
mapboxgl.workerUrl = `/mapbox-gl-csp-worker.js?v=${mapboxgl.version}`

const token = env.MAPBOX_ACCESS_TOKEN

const mapboxSource = (source: unknown) => source as MapboxGeoJSONSource

const engine: MapEngine = {
  provider: 'mapbox',
  available: !!token,
  gl: mapboxgl as unknown as MapLibrary,
  localeKeys: MAPBOX_LOCALE_KEYS,
  createMap: (options) => {
    try {
      return new mapboxgl.Map({
        ...options,
        accessToken: token,
        // mapbox-gl v3 defaults to the globe; the flat map reads better at city scale.
        projection: 'mercator',
        // Added by `useMap`, in the corner asked for.
        attributionControl: false,
      }) as unknown as EngineMap
    } catch (error) {
      if (error instanceof Error && /webgl/i.test(error.message)) {
        throw new MapUnsupportedError(error)
      }
      throw error
    }
  },
  clusterLeaves: (source, clusterId, limit, offset) =>
    new Promise((resolve, reject) => {
      mapboxSource(source).getClusterLeaves(
        clusterId,
        limit,
        offset,
        (error, leaves) => (error ? reject(error) : resolve(leaves ?? []))
      )
    }),
  clusterExpansionZoom: (source, clusterId) =>
    new Promise((resolve, reject) => {
      mapboxSource(source).getClusterExpansionZoom(clusterId, (error, zoom) =>
        error || typeof zoom !== 'number' ? reject(error) : resolve(zoom)
      )
    }),
}

export default engine
