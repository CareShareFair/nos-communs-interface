/** A point as the API and the search index give it (`lon`, not the engine's `lng`). */
export type LatLon = { lat: number; lon: number }

/**
 * A point of a hit. It may name its place (`address`, else `city`): the pins of a material
 * spread over places then say which one they stand for; without it they are numbered.
 */

/** A finite point within the bounds of the globe. */
export const isLatLon = (value: unknown): value is LatLon => {
  if (!value || typeof value !== 'object') {
    return false
  }
  const { lat, lon } = value as Record<string, unknown>

  return (
    typeof lat === 'number' &&
    typeof lon === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lon) <= 180
  )
}
