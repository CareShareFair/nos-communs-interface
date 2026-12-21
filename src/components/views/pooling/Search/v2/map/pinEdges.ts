import type { Map as MapLibreMap, Marker } from 'maplibre-gl'

import { PIN_CLASS } from './pinElements'

/**
 * Pins near a side of the map. A pin hangs centred above its point, so one near a side
 * reaches out of the map and is cut (the region clips its overflow) — at rest in the card
 * density, or once unfolded by a hover, the focus or its row. Near a side the card is laid
 * from its point inwards instead: the thumbnail stays on the point and the text extends toward
 * the inside of the map (`pinStyles.ts`, `data-edge`). Plain DOM work on the markers, like the
 * pointing: no React render on a pan.
 */

export type PinEdge = 'left' | 'right' | null

/** The `data-edge` attribute of a pin. */
export const PIN_EDGE_ATTRIBUTE = 'edge'

/**
 * How far a centred, unfolded card reaches from its point (CSS px): half the widest card at
 * each breakpoint of `pinStyles.ts` (13rem, from `md` too — Chakra's 48em).
 */
export const PIN_REACH = { base: 104, md: 104 } as const
const MD_QUERY = '(min-width: 48em)'

/** The side a point `x` px from the left of a map `width` px wide is too close to, if any. */
export const pinEdgeAt = (x: number, width: number, reach: number): PinEdge => {
  if (x < reach) {
    return 'left'
  }

  return x > width - reach ? 'right' : null
}

/** Writes the side on the pin, only when it changes: no style invalidation on each frame. */
export const applyPinEdge = (element: HTMLElement, edge: PinEdge) => {
  if ((element.dataset[PIN_EDGE_ATTRIBUTE] ?? null) === edge) {
    return
  }
  if (edge) {
    element.dataset[PIN_EDGE_ATTRIBUTE] = edge
  } else {
    delete element.dataset[PIN_EDGE_ATTRIBUTE]
  }
}

/** The reach of a card on this screen. */
export const currentPinReach = (): number =>
  typeof window !== 'undefined' && window.matchMedia?.(MD_QUERY).matches
    ? PIN_REACH.md
    : PIN_REACH.base

type EdgeMap = Pick<MapLibreMap, 'project' | 'getContainer'>
/** What is read of a `Marker` (a position, `LngLatLike`, is enough for `project`). */
type EdgeMarker = Pick<Marker, 'getElement'> & {
  getLngLat: () => { lng: number; lat: number }
}

/**
 * Marks, among the given markers, the pins too close to a side of the map. Call after a move
 * of the map (the points travel) and once new markers are on it.
 */
export const placePinEdges = (
  map: EdgeMap,
  markers: Iterable<EdgeMarker>,
  reach = currentPinReach()
) => {
  const width = map.getContainer().clientWidth
  for (const marker of markers) {
    const element = marker.getElement()
    if (!element.classList.contains(PIN_CLASS)) {
      continue
    }
    const { x } = map.project(marker.getLngLat())
    applyPinEdge(element, pinEdgeAt(x, width, reach))
  }
}
