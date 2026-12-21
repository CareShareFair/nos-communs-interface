import type { CircleSeat } from '@/components/molecules/Map/seats/circleSeats'

import type { ResultPillTone } from '../results/ResultPill'
import { groupByPlace, parsePositions, type PickupSpot } from './positions'

/**
 * What the hover cards of the map tell (`MapHoverCard`), read from the page of results already
 * loaded and the seats already on the map: no request of their own. Pure, the labels given
 * ready-made by `useHoverCardData`.
 */

/** A result, as its larger card tells it. */
export type PinCardInfo = {
  slug: string
  /** Its whole name (the pin cuts it). */
  name: string
  picture: string | null
  priceLabel: string | null
  /** "Owner · City". */
  owner: string | null
  /** "via Circle": the circle whose price is shown, when it is not the owner. */
  via: string | null
  /** "12 available", or with dates what is free then. */
  availableLabel: string | null
  availableTone: ResultPillTone
  distanceLabel: string | null
  /** Its pickup places, when its units are spread over several (a pin at each). */
  places: PickupSpot[]
}

/** The seat of a community, as its larger card tells it. */
export type SeatCardInfo = {
  slug: string
  name: string
  logoUrl: string | null
  /** Its town, as the results it owns tell it; null when none of them is on the page. */
  city: string | null
  /** Results of the page it owns or lends through. */
  resultCount: number
}

/** What a seat's card reads of a result. */
export type SeatResult = {
  slug: string
  accessCircleSlug?: string | null
  mainOwnershipCircle?: { slug?: string | null; city?: string | null } | null
}

/** The pickup places of a result, when there are several (none for a single place). */
export const spreadPlaces = (
  positionsJson: string | null | undefined
): PickupSpot[] => {
  const places = groupByPlace(parsePositions(positionsJson))

  return places.length > 1 ? places : []
}

/** The place a pin stands for, from its id (`<slug>:<place index>`), 1-based; null if alone. */
export const pinPlace = (
  info: Pick<PinCardInfo, 'places'>,
  pinId: string | undefined
): { index: number; total: number; label: string | null } | null => {
  if (info.places.length < 2 || !pinId) {
    return null
  }
  const index = Number(pinId.slice(pinId.lastIndexOf(':') + 1))
  const place = Number.isInteger(index) ? info.places[index] : undefined

  return place
    ? { index: index + 1, total: info.places.length, label: place.label }
    : null
}

/**
 * The cards of the seats that can be picked (with a slug): the results of the page each
 * community owns or lends through, and its town as they tell it.
 */
export const seatCardInfos = (
  seats: ReadonlyArray<CircleSeat>,
  results: ReadonlyArray<SeatResult>
): Map<string, SeatCardInfo> => {
  const cards = new Map<string, SeatCardInfo>()
  for (const seat of seats) {
    if (!seat.slug) {
      continue
    }
    let city: string | null = null
    let resultCount = 0
    for (const result of results) {
      const owner = result.mainOwnershipCircle
      const ownedHere = !!owner?.slug && owner.slug === seat.slug
      if (ownedHere || result.accessCircleSlug === seat.slug) {
        resultCount += 1
      }
      if (ownedHere && !city && owner?.city?.trim()) {
        city = owner.city.trim()
      }
    }
    cards.set(seat.slug, {
      slug: seat.slug,
      name: seat.name,
      logoUrl: seat.logoUrl,
      city,
      resultCount,
    })
  }

  return cards
}
