import type { GeoJSONSource, Marker } from 'maplibre-gl'

import { mapEngine } from '@/config/map/engine'

import { CLUSTER_CLASS, PIN_CLASS } from './pinElements'
import type { HoverStore } from './useHoverSync'

/**
 * Markers of the result pointed at (`useHoverSync`): its pins, or the group holding one of
 * them. Plain DOM work, on the markers the engine positions.
 */

/**
 * Pins of a cluster read to know which results it holds, unless told how many it has: a page
 * of results rarely has more, but a material spread over places has a pin at each.
 */
const MAX_CLUSTER_LEAVES = 100

/**
 * The `data-pointing` attribute of the map's container: a result is pointed at and one of its
 * markers is on the map, so the other markers step back a little (`pinStyles.ts`) and every
 * pin of that result — one per pickup place — stands out together.
 */
export const POINTING_ATTRIBUTE = 'pointing'

/**
 * Whether a marker stands for the pointed-at result: a pin of it, or a group holding one of its
 * pins. A pointed or selected pin stays above its neighbours.
 */
export const applyPointed = (element: HTMLElement, slug: string | null) => {
  if (element.classList.contains(PIN_CLASS)) {
    element.dataset.pointed = String(element.dataset.slug === slug)
  } else if (element.classList.contains(CLUSTER_CLASS)) {
    const slugs = element.dataset.slugs?.split(' ') ?? []
    element.dataset.pointed = String(!!slug && slugs.includes(slug))
  }
  const raised =
    element.dataset.pointed === 'true' || element.dataset.selected === 'true'
  element.style.zIndex = raised ? '2' : ''
}

/** The elements of the markers on the map. */
export const markerElements = (
  markers: ReadonlyMap<string, Pick<Marker, 'getElement'>>
): HTMLElement[] =>
  Array.from(markers.values(), (marker) => marker.getElement())

/**
 * Writes on the map's container whether one of `elements` is pointed at (`POINTING_ATTRIBUTE`),
 * from their `data-pointed`: only when it changes, as every marker's style depends on it.
 */
export const syncPointing = (
  container: HTMLElement,
  elements: Iterable<HTMLElement>
) => {
  let pointing = false
  for (const element of elements) {
    if (element.dataset.pointed === 'true') {
      pointing = true
      break
    }
  }
  const value = String(pointing)
  if (container.dataset[POINTING_ATTRIBUTE] !== value) {
    container.dataset[POINTING_ATTRIBUTE] = value
  }
}

/** Points every marker at `slug` (`applyPointed`), then the container (`syncPointing`). */
export const applyPointedAll = (
  container: HTMLElement,
  elements: ReadonlyArray<HTMLElement>,
  slug: string | null
) => {
  elements.forEach((element) => applyPointed(element, slug))
  syncPointing(container, elements)
}

/**
 * Reads the results a group holds into its element (`data-slugs`), then marks it if one of them
 * is pointed at meanwhile (`currentSlug`, read when the answer comes). `onLoaded` gets the
 * slugs of its pins: a material spread over places has several pins in a group. `limit` is
 * the number of its pins (`point_count`), so that every one of them is read.
 */
export const loadClusterSlugs = (
  source: GeoJSONSource | undefined,
  clusterId: number,
  element: HTMLElement,
  currentSlug: () => string | null,
  onLoaded?: (slugs: string[]) => void,
  limit = MAX_CLUSTER_LEAVES
) => {
  if (!source) {
    return
  }
  mapEngine()
    .clusterLeaves(source, clusterId, Math.max(1, limit), 0)
    .then((leaves) => {
      const slugs = leaves.map((leaf) => String(leaf.properties?.slug ?? ''))
      element.dataset.slugs = slugs.join(' ')
      applyPointed(element, currentSlug())
      onLoaded?.(slugs)
    })
    // The group is gone (new results, a zoom): its marker goes with it.
    .catch(() => undefined)
}

/**
 * Before a marker leaves the map (merged into a group on zoom, or replaced by new results): a
 * removed element gets no `mouseleave` nor `blur`, so a pin under the pointer or focused would
 * keep its row framed. Only that pin's own pointing is released, not another pin of the result.
 */
export const releasePointing = (
  element: HTMLElement,
  hover: HoverStore | null | undefined
) => {
  const slug = element.dataset.slug
  if (!hover || !slug || !element.classList.contains(PIN_CLASS)) {
    return
  }
  if (element.matches(':hover') || element === document.activeElement) {
    hover.leave(slug, 'map')
  }
}

/** Takes a marker off the map, releasing its pointing first (`releasePointing`). */
export const removeMarker = (
  marker: Pick<Marker, 'getElement' | 'remove'>,
  hover: HoverStore | null | undefined
) => {
  releasePointing(marker.getElement(), hover)
  marker.remove()
}
