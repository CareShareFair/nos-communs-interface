import type { Map as MapLibreMap, Popup } from 'maplibre-gl'

import { mapEngine } from '@/config/map/engine'

import type { CircleSeat } from './circleSeats'
import { mapPopupContent, POPUP_CLASS } from '../mapPopup'
import { seatListElement } from './seatElement'
import type { SeatGroup } from './seatGroups'
import { SEAT_SIZE } from './seatLayers'

type Options = {
  map: MapLibreMap
  group: SeatGroup
  /** The group's avatar: the focus comes back to it. */
  trigger: HTMLElement
  /** "Seats of X, Y and Z: pick a community", the name of the list. */
  label: string
  /** The name of each entry, like that of a lone seat. */
  seatLabel: (name: string) => string
  /** "Close the list", the popup's close button. */
  closeLabel: string
  onPick: (seat: CircleSeat) => void
  /** The list opened, for the caller to close it with the seats it lists. */
  onPopup: (popup: Popup) => void
}

/**
 * The communities of a group of seats, listed in a popup over their shared avatar: each a
 * button that picks it. The focus moves into the list and comes back to the avatar when the
 * list closes (Escape, its close button, the focus leaving it) unless a community was picked.
 * The same popup as a group of pins of the search at one pickup place (`mapPopup.ts`).
 */
export const openSeatList = ({
  map,
  group,
  trigger,
  label,
  seatLabel,
  closeLabel,
  onPick,
  onPopup,
}: Options) => {
  let picked = false
  const popup = new (mapEngine().gl.Popup)({
    className: POPUP_CLASS,
    anchor: 'bottom',
    offset: SEAT_SIZE / 2 + 6,
    maxWidth: '20rem',
    focusAfterOpen: false,
    // Ours, translated (see `mapPopupContent`).
    closeButton: false,
  })
  const close = () => popup.remove()
  const list = seatListElement(group.seats, label, seatLabel, (seat) => {
    picked = true
    close()
    onPick(seat)
  })
  const content = mapPopupContent(list, closeLabel, close)
  popup.setLngLat([group.lng, group.lat]).setDOMContent(content).addTo(map)
  trigger.setAttribute('aria-expanded', 'true')
  popup.on('close', () => {
    trigger.setAttribute('aria-expanded', 'false')
    // The focus was in the list, now gone with it: back to the avatar (not after a pick, the
    // pick takes it; nor after a click on the map, which took it).
    const active = document.activeElement
    const lost = !active || active === document.body || content.contains(active)
    if (!picked && lost && trigger.isConnected) {
      trigger.focus({ preventScroll: true })
    }
  })
  onPopup(popup)
  // Without `preventScroll` the browser scrolls the map's clipped container to the list.
  list.querySelector('button')?.focus({ preventScroll: true })
}
