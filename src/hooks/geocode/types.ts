/** A place found for an address, whatever the service that found it. */
export type GeocodedPlace = {
  /** Stable id of the place, as its service knows it. */
  id: string
  /** Full name on one line ("12 Rue X, 69001 Lyon, France"). */
  label: string
  lat: number
  lng: number
  /** Parts of the address, when the service gives them (Nos Communs: saved with a profile). */
  parts?: AddressParts
}

/** Parts of a found address; each one empty when unknown. */
export type AddressParts = {
  /** House number and street ("12 Rue X"). */
  street: string
  postcode: string
  city: string
  country: string
  /** ISO 3166-1 alpha-2, upper case ("FR"). */
  countryCode: string
}

export type GeocodeOptions = {
  /** Number of places to return. */
  limit?: number
  /** Language of the labels (`fr`, `en`…), where the service has it. */
  language?: string
  /** Places near this point come first. */
  proximity?: { lat: number; lng: number } | null
}

/**
 * A forward geocoding service: the request for a query and the reading of its answer, both
 * pure, so each service is tested without a network. `useGeocode` does the fetching.
 */
export type Geocoder = {
  /** False when it cannot answer as configured (an account token missing). */
  available: boolean
  /** URL of the request for `query`, as typed (prefix match). */
  url: (query: string, options?: GeocodeOptions) => string
  /** Places of its response; anything malformed reads as no place. */
  parse: (data: unknown) => GeocodedPlace[]
}
