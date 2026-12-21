import type { LngLatBoundsLike, Map as MapLibreMap } from 'maplibre-gl'
import { useEffect, useRef } from 'react'

import type { CircleSeat } from './circleSeats'

/** Zoom on a lone seat, and the deepest a fit goes: its streets around it. */
export const SEAT_ZOOM = 13.5
/** Room kept around the seats by a fit (px): an avatar and the start of its name. */
const FIT_PADDING = 80

export type SeatsCamera =
  { center: [number, number]; zoom: number } | { bounds: LngLatBoundsLike }

/** Where the map shows every seat: centred on a lone one, fitted to several, nowhere for none. */
export const seatsCamera = (
  seats: ReadonlyArray<CircleSeat>
): SeatsCamera | null => {
  if (seats.length === 0) {
    return null
  }
  if (seats.length === 1) {
    return { center: [seats[0].lng, seats[0].lat], zoom: SEAT_ZOOM }
  }
  const lngs = seats.map((seat) => seat.lng)
  const lats = seats.map((seat) => seat.lat)

  return {
    bounds: [
      [Math.min(...lngs), Math.min(...lats)],
      [Math.max(...lngs), Math.max(...lats)],
    ],
  }
}

/** Identity of a set of seats, whatever their order: the map fits again when it changes. */
const seatsKey = (seats: ReadonlyArray<CircleSeat>) =>
  seats
    .map((seat) => seat.id)
    .sort()
    .join('|')

/**
 * The map shows every seat, once per set of seats: a new map for the same seats (a theme
 * change rebuilds it where the user was looking) stays where it is.
 */
export const useFitSeats = (
  map: MapLibreMap | null,
  seats: ReadonlyArray<CircleSeat>,
  motion: (duration: number) => number
) => {
  const fittedRef = useRef<string | null>(null)
  const key = seatsKey(seats)

  useEffect(() => {
    const camera = seatsCamera(seats)
    if (!map || !camera || fittedRef.current === key) {
      return
    }
    fittedRef.current = key
    const duration = motion(800)
    if ('bounds' in camera) {
      map.fitBounds(camera.bounds, {
        padding: FIT_PADDING,
        maxZoom: SEAT_ZOOM,
        duration,
      })
    } else {
      map.easeTo({ ...camera, duration })
    }
  }, [map, key])
}
