import { isLatLon } from '../latLon'

/**
 * The seat of a community on a map: where it is, its name and its logo (`useSeatLandmarks`).
 */

export type CircleSeat = {
  id: string
  /** Its slug, when the query selects it (the origin `around=c:<slug>`). */
  slug: string | null
  name: string
  lng: number
  lat: number
  /** Its logo, drawn on its landmark; the initial of its name without one. */
  logoUrl: string | null
}

type CircleWithPosition = {
  id: string
  slug?: string | null
  name?: string | null
  latitude?: string | null
  longitude?: string | null
  logo?: { contentUrl?: string | null } | null
}

/** Seats of my communities that have a position (the API sends coordinates as strings). */
export const circleSeats = (
  circles: ReadonlyArray<CircleWithPosition | null | undefined>
): CircleSeat[] =>
  circles.flatMap((circle) => {
    if (!circle?.name || !circle.latitude || !circle.longitude) {
      return []
    }
    const lat = Number(circle.latitude)
    const lon = Number(circle.longitude)

    return isLatLon({ lat, lon })
      ? [
          {
            id: circle.id,
            slug: circle.slug ?? null,
            name: circle.name,
            lng: lon,
            lat,
            logoUrl: circle.logo?.contentUrl || null,
          },
        ]
      : []
  })
