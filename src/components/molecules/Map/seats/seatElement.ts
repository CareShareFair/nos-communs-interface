import type { CircleSeat } from './circleSeats'
import { keepButtonRole, stopMapGestures } from '../markerButtons'
import type { SeatGroup } from './seatGroups'
import { SEAT_SIZE } from './seatLayers'

/**
 * The avatar of the seat of a community: a small round marker with its logo (its initial
 * without one), under any other marker of the map (the pins of the search). Its name
 * is not here: the engine draws it beside, where there is room (`seatLayers.ts`). Seats that
 * would stack (`seatGroups.ts`) share one avatar, that of the first, with a "+N" badge.
 */

export const SEAT_CLASS = 'map-seat'
/** The round face inside the marker: what grows on hover (the engine owns the marker's transform). */
export const SEAT_FACE_CLASS = 'map-seat-face'
const SEAT_COUNT_CLASS = 'map-seat-count'

/**
 * A seat (or a group of them) as a button, named by the map that shows it ("Seat of X: search
 * in this community", "Seats of X, Y and Z: pick a community"; its tooltip too), that picks
 * its community or lists them; a landmark hidden from assistive tech when nothing can be
 * picked.
 */
export const seatElement = (
  group: SeatGroup,
  label: string,
  onActivate?: (trigger: HTMLElement) => void
): HTMLElement => {
  const [first] = group.seats
  const element = document.createElement(onActivate ? 'button' : 'div')
  element.className = SEAT_CLASS
  element.title = label
  element.dataset.testid = 'map-seat'
  element.dataset.count = String(group.seats.length)
  if (group.seats.length === 1 && first.slug) {
    element.dataset.slug = first.slug
  }

  const face = document.createElement('span')
  face.className = SEAT_FACE_CLASS
  // The initial, under the logo: what shows without one, or should it fail to load.
  const initial = document.createElement('span')
  initial.textContent = first.name.trim().charAt(0).toUpperCase()
  face.append(initial)
  if (first.logoUrl) {
    const logo = document.createElement('img')
    logo.alt = ''
    logo.decoding = 'async'
    logo.width = SEAT_SIZE
    logo.height = SEAT_SIZE
    logo.addEventListener('error', () => logo.remove())
    logo.src = first.logoUrl
    face.append(logo)
  }
  face.setAttribute('aria-hidden', 'true')
  element.append(face)
  if (group.seats.length > 1) {
    const count = document.createElement('span')
    count.className = SEAT_COUNT_CLASS
    // Drawn by CSS (`::before`), not as text: the button's name lists the communities, and
    // a "+N" text node missing from it would break "label in name" (WCAG 2.5.3).
    count.dataset.more = `+${group.seats.length - 1}`
    count.setAttribute('aria-hidden', 'true')
    element.append(count)
  }

  if (element instanceof HTMLButtonElement) {
    element.type = 'button'
    element.setAttribute('aria-label', label)
    if (group.seats.length > 1) {
      // A disclosure of a plain list of buttons, not a menu: `openSeatList` toggles it.
      element.setAttribute('aria-expanded', 'false')
    }
    keepButtonRole(element)
    stopMapGestures(element)
    element.addEventListener('click', (event) => {
      event.stopPropagation()
      onActivate?.(element)
    })
  } else {
    element.setAttribute('aria-hidden', 'true')
  }

  return element
}

/**
 * The communities of a group of seats, as a named list of buttons (the popup of the group):
 * each named like a lone seat, and picks it.
 */
export const seatListElement = (
  seats: ReadonlyArray<CircleSeat>,
  label: string,
  seatLabel: (name: string) => string,
  onPick: (seat: CircleSeat) => void
): HTMLUListElement => {
  const list = document.createElement('ul')
  list.setAttribute('aria-label', label)
  for (const seat of seats) {
    const item = document.createElement('li')
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = seat.name
    button.setAttribute('aria-label', seatLabel(seat.name))
    button.dataset.testid = 'map-seat-pick'
    if (seat.slug) {
      button.dataset.slug = seat.slug
    }
    button.addEventListener('click', () => onPick(seat))
    item.appendChild(button)
    list.appendChild(item)
  }

  return list
}

/** Look of the avatars, for the `css` of the map container (theme tokens only). */
export const seatCss = {
  [`& .${SEAT_CLASS}`]: {
    // Under the other markers of the map (the search's pins, zIndex 1). Only sized: the engine
    // positions it.
    zIndex: 0,
    display: 'block',
    width: `${SEAT_SIZE}px`,
    height: `${SEAT_SIZE}px`,
    p: 0,
    bg: 'transparent',
    border: 'none',
    rounded: 'full',
    '& > *': { pointerEvents: 'none' },
    [`& .${SEAT_FACE_CLASS}`]: {
      position: 'relative',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: 'full',
      height: 'full',
      rounded: 'full',
      overflow: 'hidden',
      bg: 'brand.subtle',
      color: 'brand.fg',
      fontSize: 'xs',
      fontWeight: 'bold',
      lineHeight: 1,
      borderWidth: '2px',
      borderStyle: 'solid',
      borderColor: 'bg.panel',
      boxShadow: 'sm',
      transition: 'transform 0.12s, border-color 0.12s',
      _motionReduce: { transition: 'none' },
      '& img': {
        position: 'absolute',
        inset: 0,
        width: 'full',
        height: 'full',
        objectFit: 'cover',
        bg: 'bg.panel',
      },
    },
    // "+N": the other communities at this place, at the top end corner of the avatar.
    [`& .${SEAT_COUNT_CLASS}`]: {
      position: 'absolute',
      top: '-5px',
      insetEnd: '-7px',
      minW: '1.125rem',
      h: '1.125rem',
      px: 1,
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      rounded: 'full',
      bg: 'bg.inverted',
      color: 'fg.inverted',
      fontSize: '2xs',
      fontWeight: 'bold',
      lineHeight: 1,
      borderWidth: '2px',
      borderStyle: 'solid',
      borderColor: 'bg.panel',
      '&::before': { content: 'attr(data-more)' },
    },
    '&[aria-hidden]': { pointerEvents: 'none' },
    '&:is(button)': { cursor: 'pointer' },
    [`&:is(button):hover .${SEAT_FACE_CLASS}, &:is(button):focus-visible .${SEAT_FACE_CLASS}`]:
      {
        transform: 'scale(1.15)',
        borderColor: 'fg',
      },
    '&:focus-visible': {
      outline: '3px solid',
      outlineColor: 'brand.border',
      outlineOffset: '2px',
    },
  },
} as const
