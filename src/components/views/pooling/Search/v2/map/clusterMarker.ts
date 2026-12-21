import type { GeoJSONSource } from 'maplibre-gl'

import { clusterElement } from './pinElements'
import { loadClusterSlugs } from './pointedMarkers'

type Options = {
  source: GeoJSONSource | undefined
  clusterId: number
  /** Pins in the group (`point_count`). */
  count: number
  /** "3 results here". */
  label: (count: number) => string
  onClick: (button: HTMLButtonElement) => void
  /** The result pointed at now, read when the group's results are known. */
  currentSlug: () => string | null
  /** The group's results are known (it may be pointed at now). */
  onLoaded: () => void
}

/**
 * The marker of a group of pins, counting the results it holds. The engine counts pins
 * (`point_count`), and a material spread over several pickup places has a pin at each: two of
 * them in one group would count it twice. So the group shows that count only until its pins
 * are read (`loadClusterSlugs`, which every group does anyway to be pointed at), then the
 * count of distinct results, in its text and its name alike — only once every pin is read: a
 * part of them would undercount the group.
 */
export const clusterMarkerElement = ({
  source,
  clusterId,
  count,
  label,
  onClick,
  currentSlug,
  onLoaded,
}: Options): HTMLButtonElement => {
  const element = clusterElement(count, label(count), onClick)
  loadClusterSlugs(
    source,
    clusterId,
    element,
    currentSlug,
    (slugs) => {
      const results = new Set(slugs).size
      if (slugs.length === count && results > 0 && results < count) {
        element.textContent = String(results)
        element.setAttribute('aria-label', label(results))
      }
      onLoaded()
    },
    count
  )

  return element
}
