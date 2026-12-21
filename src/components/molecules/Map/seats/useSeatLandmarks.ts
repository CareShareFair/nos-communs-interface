import type {
  GeoJSONSource,
  Map as MapLibreMap,
  Marker,
  Popup,
} from 'maplibre-gl'
import { useEffect, useRef } from 'react'

import { mapEngine } from '@/config/map/engine'

import type { CircleSeat } from './circleSeats'
import { SEAT_CLASS, seatElement } from './seatElement'
import { groupSeats, type SeatGroup } from './seatGroups'
import {
  readMapColors,
  SEAT_LABEL_LAYER,
  SEAT_SLOT_IMAGE,
  SEAT_SLOT_LAYER,
  seatLabelLayer,
  SEATS_SOURCE,
  seatSlotImage,
  seatSlotLayer,
  seatsToGeoJson,
  styleTextFont,
} from './seatLayers'
import { openSeatList } from './seatList'

type Options = {
  map: MapLibreMap | null
  seats: ReadonlyArray<CircleSeat>
  /** Layer of the map's primary content (the search's results): the seats go under it. */
  below?: string
  /** The name of a seat's button ("Seat of X: search in this community"). */
  label: (name: string) => string
  /** The name of the button of stacked seats ("Seats of X, Y and Z: pick a community"). */
  groupLabel: (names: string[]) => string
  /** "Close the list": the close button of the list of stacked seats. */
  closeLabel: string
  /** A seat picked (the slug of its community). Without it, the seats are landmarks only. */
  onPick?: (slug: string) => void
}

/** Another marker (a result) after this seat marker: the seat would come first on Tab. */
const resultAfter = (element: Element): boolean => {
  for (
    let next = element.nextElementSibling;
    next;
    next = next.nextElementSibling
  ) {
    if (!next.classList.contains(SEAT_CLASS)) {
      return true
    }
  }

  return false
}

/**
 * The seats of communities on a map: an avatar each (an HTML marker, a named button that
 * picks the community) and, from a regional zoom, its name drawn by the engine beside it where
 * there is room — never over an avatar or another name (`seatLayers.ts`). Seats that would
 * stack at the current zoom share one avatar (`seatGroups.ts`), a button that lists their
 * communities (`seatList.ts`). On the search map they are discreet landmarks under the
 * results; on the map of communities, the content itself.
 */
export const useSeatLandmarks = ({
  map,
  seats,
  below,
  label,
  groupLabel,
  closeLabel,
  onPick,
}: Options) => {
  // Read by marker handlers created long before: always the latest callbacks.
  const handlersRef = useRef({ label, groupLabel, closeLabel, onPick })
  handlersRef.current = { label, groupLabel, closeLabel, onPick }

  // Image, source and layers, once per map instance (a theme change rebuilds the map: the
  // colours and the fonts of its style are read again).
  useEffect(() => {
    if (!map) {
      return
    }
    const font = styleTextFont(map)
    const colors = readMapColors(map.getContainer())
    const before = below && map.getLayer(below) ? below : undefined
    if (!map.hasImage(SEAT_SLOT_IMAGE)) {
      map.addImage(SEAT_SLOT_IMAGE, seatSlotImage(), { pixelRatio: 1 })
    }
    map.addSource(SEATS_SOURCE, {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    })
    // Bottom to top: the names, then the slots that keep them clear of the avatars.
    map.addLayer(seatLabelLayer(font, colors), before)
    map.addLayer(seatSlotLayer(), before)

    return () => {
      if (!map.getStyle()) {
        return
      }
      for (const id of [SEAT_SLOT_LAYER, SEAT_LABEL_LAYER]) {
        if (map.getLayer(id)) {
          map.removeLayer(id)
        }
      }
      if (map.getSource(SEATS_SOURCE)) {
        map.removeSource(SEATS_SOURCE)
      }
      if (map.hasImage(SEAT_SLOT_IMAGE)) {
        map.removeImage(SEAT_SLOT_IMAGE)
      }
    }
  }, [map, below])

  // The seats, grouped at each zoom: their names for the engine, their avatars as markers kept
  // by group (a zoom that leaves a group as it was leaves its marker, and the focus on it).
  useEffect(() => {
    if (!map) {
      return
    }
    const markers = new Map<string, Marker>()
    let popup: { key: string; popup: Popup } | null = null
    const closeList = () => {
      popup?.popup.remove()
      popup = null
    }

    const activation = (group: SeatGroup) => {
      const { onPick: pick } = handlersRef.current
      const pickable = group.seats.filter((seat) => seat.slug)
      if (!pick || pickable.length === 0) {
        return undefined
      }
      if (group.seats.length === 1) {
        return () => handlersRef.current.onPick?.(pickable[0].slug ?? '')
      }

      return (trigger: HTMLElement) => {
        closeList()
        openSeatList({
          map,
          group: { ...group, seats: pickable },
          trigger,
          label: handlersRef.current.groupLabel(
            pickable.map((seat) => seat.name)
          ),
          seatLabel: handlersRef.current.label,
          closeLabel: handlersRef.current.closeLabel,
          onPick: (seat) => handlersRef.current.onPick?.(seat.slug ?? ''),
          onPopup: (opened) => {
            popup = { key: group.key, popup: opened }
          },
        })
      }
    }

    const sync = () => {
      const groups = groupSeats(seats, (lng, lat) => map.project([lng, lat]))
      map
        .getSource<GeoJSONSource>(SEATS_SOURCE)
        ?.setData(seatsToGeoJson(groups))
      const seen = new Set<string>()
      for (const group of groups) {
        seen.add(group.key)
        if (markers.has(group.key)) {
          continue
        }
        const names = group.seats.map((seat) => seat.name)
        const element = seatElement(
          group,
          names.length > 1
            ? handlersRef.current.groupLabel(names)
            : handlersRef.current.label(names[0]),
          activation(group)
        )
        markers.set(
          group.key,
          new (mapEngine().gl.Marker)({ element, anchor: 'center' })
            .setLngLat([group.lng, group.lat])
            .addTo(map)
        )
      }
      for (const [key, marker] of markers) {
        if (!seen.has(key)) {
          if (popup?.key === key) {
            closeList()
          }
          marker.remove()
          markers.delete(key)
        }
      }
    }
    sync()
    map.on('zoomend', sync)

    // Other markers (the search's results) are the primary content: added as the map renders,
    // they come before the seats on Tab. Only a seat followed by a result moves (moving one
    // fires the observer again), and a focused seat stays where it is (moving it would blur it).
    const container = map.getCanvasContainer()
    const keepSeatsLast = () => {
      const stale = [...markers.values()]
        .map((marker) => marker.getElement())
        .filter(
          (element) =>
            element.parentElement === container &&
            element !== document.activeElement &&
            resultAfter(element)
        )
      if (stale.length > 0) {
        container.append(...stale)
      }
    }
    const observer = new MutationObserver(keepSeatsLast)
    observer.observe(container, { childList: true })
    keepSeatsLast()

    return () => {
      observer.disconnect()
      map.off('zoomend', sync)
      closeList()
      markers.forEach((marker) => marker.remove())
    }
  }, [map, seats])
}
