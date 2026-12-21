import type { MapProvider } from './provider'

/**
 * The basemap of each engine when none is configured: OpenFreeMap's "Liberty" (vector tiles
 * of OpenStreetMap data, served without an account, a key or a quota) for MapLibre, Mapbox's
 * streets for Mapbox.
 */
export const DEFAULT_MAP_STYLES: Record<MapProvider, string> = {
  maplibre: 'https://tiles.openfreemap.org/styles/liberty',
  mapbox: 'mapbox://styles/mapbox/streets-v12',
}

/**
 * The style an engine loads: the configured one (`MAP_LIGHT_URL` / `MAP_DARK_URL`), or its
 * default. A `mapbox://` URL reads as none for any other engine than Mapbox, which alone can
 * load one: the map would stay blank.
 */
export const mapStyleUrl = (
  provider: MapProvider,
  configured: string | undefined
): string => {
  const url = configured?.trim()
  const loadable =
    url && (provider === 'mapbox' || !url.startsWith('mapbox://'))

  return loadable ? url : DEFAULT_MAP_STYLES[provider]
}
