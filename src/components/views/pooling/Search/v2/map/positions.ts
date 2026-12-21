/**
 * Positions of a search hit (`positionsJson`): one point per bookable unit — or, when none of
 * them has one, per unit whatever its status (the back's `collectPositions`). Pure, shared by
 * the pins of the map and the "2 pickup places" pill of the rows.
 */

import { isLatLon, type LatLon } from '@/components/molecules/Map/latLon'

export { isLatLon, type LatLon }

export type HitPosition = LatLon & { address?: string; city?: string }

/** The valid positions of a hit; anything malformed (or absent) reads as none. */
export const parsePositions = (
  json: string | null | undefined
): HitPosition[] => {
  if (!json) {
    return []
  }
  try {
    const parsed: unknown = JSON.parse(json)

    // Its `address` and `city`, when any, are read as text only (`placeLabelOf`).
    return Array.isArray(parsed)
      ? (parsed.filter(isLatLon) as HitPosition[])
      : []
  } catch {
    return []
  }
}

/** Units at the same spot (to the metre) make one place: one pin, not a stack of them. */
export const placeKey = ({ lat, lon }: LatLon) =>
  `${lat.toFixed(5)},${lon.toFixed(5)}`

/** The name a point gives its place: its street address, else its town; null for none. */
const placeLabelOf = (position: HitPosition): string | null => {
  for (const value of [position.address, position.city]) {
    const label = typeof value === 'string' ? value.trim() : ''
    if (label) {
      return label
    }
  }

  return null
}

export type PickupSpot = {
  position: LatLon
  units: number
  /** "6 rue des Mimosas", else "Gétigné": the first a point of the place gives; null for none. */
  label: string | null
}

/** The distinct places of `positions`, in the order first met, with the points at each. */
export const groupByPlace = (
  positions: ReadonlyArray<HitPosition>
): PickupSpot[] => {
  const places = new Map<string, PickupSpot>()
  for (const position of positions) {
    const key = placeKey(position)
    const place = places.get(key)
    if (place) {
      place.units += 1
      place.label ??= placeLabelOf(position)
    } else {
      places.set(key, {
        position: { lat: position.lat, lon: position.lon },
        units: 1,
        label: placeLabelOf(position),
      })
    }
  }

  return [...places.values()]
}

/** Distinct pickup places of a hit (0 without a valid position). */
export const pickupPlaceCount = (json: string | null | undefined): number =>
  groupByPlace(parsePositions(json)).length

/**
 * Whether the points of a place count its units: one point per bookable unit, every one of
 * them placed. Not when some units have no position, nor when the points are those of
 * unbookable units (none of the bookable ones has a position), nor without a count (the
 * Postgres fallback): the place is then numbered, not counted.
 */
export const unitsArePlaced = (
  positions: ReadonlyArray<LatLon>,
  bookableUnits: number
): boolean => bookableUnits > 0 && positions.length === bookableUnits
