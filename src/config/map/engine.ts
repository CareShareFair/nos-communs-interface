import type { GeoJSONSource, Map as EngineMap } from 'maplibre-gl'

import type { MapLocaleKeys } from './locale'
import { type MapProvider, mapProvider } from './provider'

/**
 * The seam between the app and the library that draws its maps. Everything that shows a map
 * goes through `useMap` (`hooks/useMap.ts`), which loads the configured engine
 * (`provider.ts`); the modules that add markers and popups to that map take the library's
 * classes from `mapEngine().gl`. No component imports a map library, and only the configured
 * one is ever downloaded (each engine is a chunk of its own).
 *
 * The shape is MapLibre's — the open implementation of the GL API, whose types the app is
 * written against. An engine gives that shape: MapLibre as it is, Mapbox by adapting the few
 * places where it differs (`engines/mapbox.ts`). An engine of another family would implement
 * the same members over its own API.
 */
export type MapEngine = {
  provider: MapProvider
  /** False when it cannot draw as configured (an account token missing). */
  available: boolean
  /** The library's classes, for what is added to a map. */
  gl: MapLibrary
  /** The strings it shows, by its own keys (`locale.ts`). */
  localeKeys: MapLocaleKeys
  /** A map in `container`; throws `MapUnsupportedError` where the browser cannot draw one. */
  createMap: (options: EngineMapOptions) => EngineMap
  /** The points of a cluster of a clustered GeoJSON source. */
  clusterLeaves: (
    source: GeoJSONSource,
    clusterId: number,
    limit: number,
    offset: number
  ) => Promise<GeoJSON.Feature[]>
  /** The zoom from which a cluster splits. */
  clusterExpansionZoom: (
    source: GeoJSONSource,
    clusterId: number
  ) => Promise<number>
}

export type MapLibrary = Pick<
  typeof import('maplibre-gl'),
  | 'Marker'
  | 'Popup'
  | 'AttributionControl'
  | 'NavigationControl'
  | 'FullscreenControl'
  | 'GeolocateControl'
>

export type ControlCorner =
  'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

export type EngineMapOptions = {
  container: HTMLElement
  /** Resolved for this engine (`style.ts`). */
  style: string
  center: [number, number]
  zoom: number
  maxZoom?: number
  fadeDuration: number
  locale: Record<string, string>
  /** Corner of the engine's wordmark, for those whose terms require one. */
  logoPosition: ControlCorner
}

/** The browser cannot draw a map (no WebGL): there is none, and the page says so. */
export class MapUnsupportedError extends Error {
  constructor(cause: unknown) {
    super('This browser cannot draw the map', { cause })
    this.name = 'MapUnsupportedError'
  }
}

const ENGINES: Record<MapProvider, () => Promise<{ default: MapEngine }>> = {
  maplibre: () => import('./engines/maplibre'),
  mapbox: () => import('./engines/mapbox'),
}

let loading: Promise<MapEngine> | null = null
let loaded: MapEngine | null = null

/** The configured engine, its library downloaded on the first call. */
export const loadMapEngine = (): Promise<MapEngine> => {
  loading ??= ENGINES[mapProvider()]().then((module) => {
    loaded = module.default

    return loaded
  })

  return loading
}

/**
 * The engine of the maps on the page. Whoever holds a map got it from `useMap`, which loaded
 * the engine first: calling this without a map is a programming error.
 */
export const mapEngine = (): MapEngine => {
  if (!loaded) {
    throw new Error('mapEngine() called before a map exists (see useMap)')
  }

  return loaded
}
