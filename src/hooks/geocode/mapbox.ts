/**
 * Forward geocoding with the Mapbox Geocoding API (v5 `mapbox.places`, needs the account
 * token): the request and the parsing, pure.
 */

import type { GeocodedPlace, GeocodeOptions, Geocoder } from './types'

const ENDPOINT = 'https://api.mapbox.com/geocoding/v5/mapbox.places'

/** URL of a forward geocoding request for `query`. */
export const geocodeUrl = (
  query: string,
  token: string,
  { limit, language, proximity }: GeocodeOptions = {}
): string => {
  const params = new URLSearchParams({ access_token: token })
  if (limit !== undefined) {
    params.set('limit', String(limit))
  }
  if (language) {
    params.set('language', language)
  }
  if (proximity) {
    params.set('proximity', `${proximity.lng},${proximity.lat}`)
  }
  // Suggestions while typing (prefix match).
  params.set('autocomplete', 'true')

  return `${ENDPOINT}/${encodeURIComponent(query.trim())}.json?${params}`
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Places of a Mapbox response; anything malformed reads as no place. */
export const parseGeocodeResponse = (data: unknown): GeocodedPlace[] => {
  if (!isRecord(data) || !Array.isArray(data.features)) {
    return []
  }

  return data.features.flatMap((feature: unknown): GeocodedPlace[] => {
    if (!isRecord(feature) || !Array.isArray(feature.center)) {
      return []
    }
    const [lng, lat] = feature.center as unknown[]
    if (
      typeof lng !== 'number' ||
      typeof lat !== 'number' ||
      !Number.isFinite(lng) ||
      !Number.isFinite(lat) ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180
    ) {
      return []
    }
    const label =
      typeof feature.place_name === 'string'
        ? feature.place_name
        : typeof feature.text === 'string'
          ? feature.text
          : ''

    return [
      {
        id: typeof feature.id === 'string' ? feature.id : `${lat},${lng}`,
        label,
        lat,
        lng,
      },
    ]
  })
}

/** Mapbox as the app's geocoder; without a token it has no answer. */
export const mapboxGeocoder = (token: string | undefined): Geocoder => ({
  available: !!token,
  url: (query, options) => geocodeUrl(query, token ?? '', options),
  parse: parseGeocodeResponse,
})
