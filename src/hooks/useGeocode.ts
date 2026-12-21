import { useEffect, useMemo, useState } from 'react'

import { type GeocodedPlace, type GeocodeOptions, geocoder } from './geocode'

export type { GeocodedPlace } from './geocode'

type Options = GeocodeOptions & {
  /** Wait this long after the last keystroke before asking the geocoder (default 500 ms). */
  debounceMs?: number
  /** Shortest query worth a request (default 3 characters). */
  minLength?: number
}

export type GeocodeState = {
  /** Places of the latest settled query, best first; empty while there is none. */
  places: GeocodedPlace[]
  loading: boolean
  /** The latest request failed (network, quota…): the places are empty. */
  failed: boolean
}

/**
 * Places matching `query` (an address, a town…) from the configured geocoder
 * (`hooks/geocode`), debounced. A new query cancels the request of the previous one, so a slow
 * answer never replaces a newer one. For a query too short, or a geocoder that cannot answer
 * (its account token missing), there is no request and no place.
 */
export const useGeocode = (
  query: string,
  { debounceMs = 500, minLength = 3, limit, language, proximity }: Options = {}
): GeocodeState => {
  const [state, setState] = useState<GeocodeState>({
    places: [],
    loading: false,
    failed: false,
  })
  const service = useMemo(geocoder, [])
  const trimmed = query.trim()
  const proximityKey = proximity ? `${proximity.lng},${proximity.lat}` : ''

  useEffect(() => {
    if (!service.available || trimmed.length < minLength) {
      setState({ places: [], loading: false, failed: false })
      return
    }
    const controller = new AbortController()
    setState((previous) => ({ ...previous, loading: true }))
    const timer = window.setTimeout(() => {
      const [lng, lat] = proximityKey ? proximityKey.split(',').map(Number) : []
      const url = service.url(trimmed, {
        limit,
        language,
        proximity: proximityKey ? { lat, lng } : null,
      })
      fetch(url, { signal: controller.signal })
        .then((response) => (response.ok ? response.json() : null))
        .then((data) => {
          if (!controller.signal.aborted) {
            const places = service.parse(data)
            setState({ places, loading: false, failed: data === null })
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setState({ places: [], loading: false, failed: true })
          }
        })
    }, debounceMs)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [service, trimmed, minLength, debounceMs, limit, language, proximityKey])

  return state
}
