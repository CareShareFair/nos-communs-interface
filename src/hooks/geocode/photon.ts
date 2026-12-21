/**
 * Forward geocoding with Photon (https://photon.komoot.io, OpenStreetMap data, no account):
 * the request and the parsing, pure.
 */

import type { GeocodedPlace, GeocodeOptions, Geocoder } from './types'

/** The public instance, a courtesy of komoot: debounce what is sent to it. */
export const DEFAULT_PHOTON_URL = 'https://photon.komoot.io/api/'

/** Photon answers 400 to any other language; left out, the names are the local ones. */
const LANGUAGES = new Set(['de', 'en', 'fr'])

/** URL of a forward geocoding request for `query` on the Photon instance at `endpoint`. */
export const geocodeUrl = (
  query: string,
  endpoint: string,
  { limit, language, proximity }: GeocodeOptions = {}
): string => {
  const params = new URLSearchParams({ q: query.trim() })
  if (limit !== undefined) {
    params.set('limit', String(limit))
  }
  const lang = language?.toLowerCase().split('-')[0]
  if (lang && LANGUAGES.has(lang)) {
    params.set('lang', lang)
  }
  if (proximity) {
    params.set('lat', String(proximity.lat))
    params.set('lon', String(proximity.lng))
  }

  return `${endpoint}${endpoint.includes('?') ? '&' : '?'}${params}`
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const text = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : ''

/**
 * The address of a Photon feature on one line: its name (a town, a shop…), its street with
 * the house number, its postcode and town, its country. A part said twice is said once (a
 * town is its own name).
 */
const placeLabel = (properties: Record<string, unknown>): string => {
  const street = [text(properties.housenumber), text(properties.street)]
    .filter(Boolean)
    .join(' ')
  const town =
    text(properties.city) || text(properties.town) || text(properties.village)
  const parts = [
    text(properties.name),
    street,
    [text(properties.postcode), town].filter(Boolean).join(' '),
    text(properties.country),
  ].filter(Boolean)

  return parts.filter((part, index) => parts.indexOf(part) === index).join(', ')
}

/** Places of a Photon response (GeoJSON); anything malformed reads as no place. */
export const parseGeocodeResponse = (data: unknown): GeocodedPlace[] => {
  if (!isRecord(data) || !Array.isArray(data.features)) {
    return []
  }

  return data.features.flatMap((feature: unknown): GeocodedPlace[] => {
    if (
      !isRecord(feature) ||
      !isRecord(feature.geometry) ||
      !Array.isArray(feature.geometry.coordinates)
    ) {
      return []
    }
    const [lng, lat] = feature.geometry.coordinates as unknown[]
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
    const properties = isRecord(feature.properties) ? feature.properties : {}
    const osmId = properties.osm_id
    const id =
      typeof osmId === 'number' || typeof osmId === 'string'
        ? `${text(properties.osm_type)}${osmId}`
        : `${lat},${lng}`

    // Nos Communs: a street found as such (a way, `osm_type` "W", `osm_key` "highway", not a
    // bus stop) has its name in `name` and no `street`; the name is then the street.
    const streetName =
      text(properties.street) ||
      (text(properties.osm_key) === 'highway' &&
      text(properties.osm_type) === 'W'
        ? text(properties.name)
        : '')
    const street = [text(properties.housenumber), streetName]
      .filter(Boolean)
      .join(' ')
    const parts = {
      street,
      postcode: text(properties.postcode),
      city:
        text(properties.city) ||
        text(properties.town) ||
        text(properties.village),
      country: text(properties.country),
      countryCode: text(properties.countrycode).toUpperCase(),
    }

    return [{ id, label: placeLabel(properties), lat, lng, parts }]
  })
}

/** Photon as the app's geocoder, on the instance at `endpoint` (default: the public one). */
export const photonGeocoder = (endpoint: string | undefined): Geocoder => {
  const instance = endpoint?.trim() || DEFAULT_PHOTON_URL

  return {
    available: true,
    url: (query, options) => geocodeUrl(query, instance, options),
    parse: parseGeocodeResponse,
  }
}
