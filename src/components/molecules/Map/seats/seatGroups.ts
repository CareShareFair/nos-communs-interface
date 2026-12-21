import type { CircleSeat } from './circleSeats'
import { SEAT_SIZE } from './seatLayers'

/**
 * Seats of my communities that would stack on the map, grouped. Several associations are
 * often domiciled at one address (a "Maison des associations"), and neighbouring seats meet
 * as the map zooms out: drawn each as its own avatar they would pile up at one pixel, only
 * the top one visible and clickable. Pure: the projection to pixels is given.
 */

/**
 * Closer than this (px), two avatars are one: a width, plus the overhang of the "+N" badge of
 * a group, which would otherwise cover the edge of a neighbour.
 */
export const GROUP_DISTANCE = SEAT_SIZE + 8

/** A pixel on the map of a seat. */
export type Project = (lng: number, lat: number) => { x: number; y: number }

export type SeatGroup = {
  /** The ids of its seats: the same seats grouped again at another zoom keep their marker. */
  key: string
  /** By name, so that the avatar and the label are those of the same seat on every zoom. */
  seats: CircleSeat[]
  lng: number
  lat: number
}

const byName = (a: CircleSeat, b: CircleSeat) =>
  a.name.localeCompare(b.name) || a.id.localeCompare(b.id)

/**
 * The seats as groups: a seat joins the first group whose avatar it would touch (closer
 * than `size` pixels to its anchor, the group's first seat, whose place the group takes);
 * the others stand alone. Deterministic: the seats are taken in the order of their names.
 */
export const groupSeats = (
  seats: ReadonlyArray<CircleSeat>,
  project: Project,
  size = GROUP_DISTANCE
): SeatGroup[] => {
  const groups: Array<SeatGroup & { x: number; y: number }> = []
  for (const seat of [...seats].sort(byName)) {
    const { x, y } = project(seat.lng, seat.lat)
    const near = groups.find(
      (group) => Math.hypot(group.x - x, group.y - y) < size
    )
    if (near) {
      near.seats.push(seat)
      near.key = `${near.key}|${seat.id}`
    } else {
      groups.push({
        key: seat.id,
        seats: [seat],
        lng: seat.lng,
        lat: seat.lat,
        x,
        y,
      })
    }
  }

  return groups.map(({ x: _x, y: _y, ...group }) => group)
}

/** "A, B and C", in the language of the page (a plain list when the locale is unknown). */
export const joinNames = (names: ReadonlyArray<string>, locale: string) => {
  try {
    return new Intl.ListFormat(locale, {
      style: 'long',
      type: 'conjunction',
    }).format(names)
  } catch {
    return names.join(', ')
  }
}
