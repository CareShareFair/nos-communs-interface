import { env } from '@/config/env'

/**
 * The services behind the maps, each chosen on its own by configuration:
 *
 * - the **engine** draws the map (`MAP_PROVIDER`), behind `MapEngine` (`engine.ts`);
 * - the **style** is its basemap (`MAP_LIGHT_URL` / `MAP_DARK_URL`, `style.ts`);
 * - the **geocoder** finds addresses (`GEOCODER`), behind `Geocoder` (`hooks/geocode`).
 *
 * A new service is a new entry here and its implementation beside the others; nothing that
 * shows a map or searches an address names a service.
 */
export const MAP_PROVIDERS = ['maplibre', 'mapbox'] as const
export type MapProvider = (typeof MAP_PROVIDERS)[number]

export const GEOCODER_PROVIDERS = ['photon', 'mapbox'] as const
export type GeocoderProvider = (typeof GEOCODER_PROVIDERS)[number]

const oneOf = <T extends string>(
  known: ReadonlyArray<T>,
  value: string | undefined
): T | null => {
  const asked = value?.trim().toLowerCase()

  return known.find((name) => name === asked) ?? null
}

/** The engine configured; MapLibre (no account needed) unless told otherwise. */
export const mapProvider = (
  configured: string | undefined = env.MAP_PROVIDER
): MapProvider => oneOf(MAP_PROVIDERS, configured) ?? 'maplibre'

/**
 * The geocoder configured; by default the one that goes with the engine (Mapbox's with a
 * Mapbox map, Photon otherwise).
 */
export const geocoderProvider = (
  configured: string | undefined = env.GEOCODER,
  engine: MapProvider = mapProvider()
): GeocoderProvider =>
  oneOf(GEOCODER_PROVIDERS, configured) ??
  (engine === 'mapbox' ? 'mapbox' : 'photon')
