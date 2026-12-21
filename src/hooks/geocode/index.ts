import { env } from '@/config/env'
import { type GeocoderProvider, geocoderProvider } from '@/config/map/provider'

import { mapboxGeocoder } from './mapbox'
import { photonGeocoder } from './photon'
import type { Geocoder } from './types'

export type {
  AddressParts,
  GeocodedPlace,
  GeocodeOptions,
  Geocoder,
} from './types'

const GEOCODERS: Record<GeocoderProvider, () => Geocoder> = {
  photon: () => photonGeocoder(env.PHOTON_URL),
  mapbox: () => mapboxGeocoder(env.MAPBOX_ACCESS_TOKEN),
}

/** The configured geocoder (`config/map/provider.ts`). */
export const geocoder = (): Geocoder => GEOCODERS[geocoderProvider()]()
