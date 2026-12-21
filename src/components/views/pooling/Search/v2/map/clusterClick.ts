import type { GeoJSONSource, Map as MapLibreMap, Popup } from 'maplibre-gl'

import {
  mapPopupContent,
  POPUP_CLASS,
} from '@/components/molecules/Map/mapPopup'
import { mapEngine } from '@/config/map/engine'

import type { ResultPinProperties } from './hitsToGeoJson'
import { placeListElement } from './pinElements'
import { USER_MOVE } from './useMapAreaSearch'

/** Leaves read for a cluster: more than a page of results never share a place. */
const MAX_LEAVES = 100

type Options = {
  map: MapLibreMap
  source: GeoJSONSource
  clusterId: number
  center: [number, number]
  /** The cluster's button: the focus comes back to it. */
  trigger: HTMLElement
  motion: (duration: number) => number
  onOpen: (slug: string, trigger: HTMLElement, rank: number) => void
  /** "3 results here": the list of a group that cannot split (at the deepest zoom). */
  clusterLabel: (count: number) => string
  /** "3 materials at this pickup place". */
  placeLabel: (count: number) => string
  /** "Close the list", the popup's close button. */
  closeLabel: string
  /** Space covered at the top and bottom of the map (the mobile sheet). */
  insets: { top: number; bottom: number }
  /** The list opened, for the caller to close it with the results it lists. */
  onPopup: (popup: Popup) => void
}

/**
 * Where to bring the group so its list opens above it, in view: near the bottom of the part of
 * the map left visible, as an offset from the map's center — the center of its padded viewport
 * (a fit leaves its padding on the map), not of its container.
 */
const listOffset = (map: MapLibreMap, { top, bottom }: Options['insets']) => {
  const height = map.getContainer().clientHeight
  const visible = Math.max(height - top - bottom, 0)
  const { top: padTop = 0, bottom: padBottom = 0 } = map.getPadding()
  const center = padTop + (height - padTop - padBottom) / 2

  return top + visible * 0.85 - center
}

const samePlace = (leaves: GeoJSON.Feature[]) => {
  const keys = new Set(
    leaves.map((leaf) =>
      leaf.geometry.type === 'Point'
        ? leaf.geometry.coordinates.map((value) => value.toFixed(4)).join(',')
        : ''
    )
  )

  return keys.size === 1
}

/**
 * The first pin of each result: a material spread over pickup places has a pin at each, and
 * is listed once, as the group counts it (`clusterMarker.ts`).
 */
const oncePerResult = (leaves: GeoJSON.Feature[]): GeoJSON.Feature[] => {
  const seen = new Set<string>()

  return leaves.filter((leaf) => {
    const slug = String(leaf.properties?.slug ?? '')
    if (seen.has(slug)) {
      return false
    }
    seen.add(slug)

    return true
  })
}

/**
 * A click on a group of pins zooms in until it splits. Pins at one pickup place (a community
 * keeping all its material at its seat), or so close that they would only split beyond the
 * deepest zoom of the map, never split: they are listed in a popup instead, each a button
 * opening its result, the focus moved into the list and given back to the group when the list
 * closes (Escape, its close button, the focus leaving it) unless a result was picked.
 */
export const openCluster = ({
  map,
  source,
  clusterId,
  center,
  trigger,
  motion,
  onOpen,
  clusterLabel,
  placeLabel,
  closeLabel,
  insets,
  onPopup,
}: Options) => {
  const showList = (leaves: GeoJSON.Feature[], label: string) => {
    const pins = leaves.map((leaf) => leaf.properties as ResultPinProperties)
    let popup: Popup | null = null
    let picked = false
    const close = () => popup?.remove()
    const list = placeListElement(pins, label, (pin) => {
      picked = true
      popup?.remove()
      onOpen(pin.slug, trigger, Number(pin.rank))
    })
    const content = mapPopupContent(list, closeLabel, close)
    map.easeTo({
      center,
      offset: [0, listOffset(map, insets)],
      duration: motion(300),
    })
    popup = new (mapEngine().gl.Popup)({
      className: POPUP_CLASS,
      anchor: 'bottom',
      offset: 24,
      maxWidth: '20rem',
      focusAfterOpen: false,
      // Ours, translated (see `mapPopupContent`).
      closeButton: false,
    })
      .setLngLat(center)
      .setDOMContent(content)
      .addTo(map)
    popup.on('close', () => {
      // The focus was in the list, now gone with it: back to the group (not after a pick,
      // the preview takes it; nor after a click on the map, which took it).
      const active = document.activeElement
      const lost =
        !active || active === document.body || content.contains(active)
      if (!picked && lost && trigger.isConnected) {
        trigger.focus({ preventScroll: true })
      }
    })
    onPopup(popup)
    // Without `preventScroll` the browser scrolls the map's clipped container to the list.
    list.querySelector('button')?.focus({ preventScroll: true })
  }

  // A group gone meanwhile (new results, a zoom) rejects: there is nothing left to open.
  const open = async () => {
    const engine = mapEngine()
    const leaves = await engine.clusterLeaves(source, clusterId, MAX_LEAVES, 0)
    if (!leaves.length) {
      return
    }
    if (samePlace(leaves)) {
      showList(leaves, placeLabel(leaves.length))
      return
    }
    const zoom = await engine.clusterExpansionZoom(source, clusterId)
    if (zoom > map.getMaxZoom()) {
      const results = oncePerResult(leaves)
      showList(results, clusterLabel(results.length))
      return
    }
    map.easeTo({ center, zoom, duration: motion(400) }, USER_MOVE)
  }
  open().catch(() => undefined)
}
