import type { Feature, FeatureCollection, Point } from 'geojson'

import type { AvailabilityStatus } from '../results/availabilityBatch'
import type { ViewerRelation } from '../results/resultRow'
import { singlePlaceText, spreadPlaceText } from './pinText'
import {
  groupByPlace,
  isLatLon,
  parsePositions,
  unitsArePlaced,
} from './positions'

export { type LatLon, parsePositions } from './positions'

/**
 * Results of a search page as map features: one pin per pickup place of each result. Pure (no
 * React, no map engine), so the labels are given ready-made and the module is unit-tested.
 */

/** What the map needs of a result, already translated. */
export type MapHit = {
  slug: string
  name: string
  /** Its cover picture, the thumbnail of its pin; none shows a placeholder. */
  picture?: string | null
  /** `[{lat, lon}]` of the search hit: one entry per bookable unit (or the material's own). */
  positionsJson?: string | null
  /** Bookable units of the material (the "N available" of its row). */
  available: number
  /** "Free", "1 € / day"… null when unknown. */
  priceLabel: string | null
  relation: ViewerRelation
  /**
   * Availability at the searched dates (its row's pill): `short` stands for the units in the
   * pin ("40", "16/40", "0"), `label` is said instead of "N available". None without dates.
   */
  coverage?: {
    status: AvailabilityStatus
    short: string | null
    label: string
  } | null
}

export type MapPinLabels = {
  /** "12 available". */
  available: (count: number) => string
  /** "10 here": the units at one pickup place of a material spread over several. */
  unitsHere: (count: number) => string
  /**
   * "16 of 30 available (across all places)": the availability at the dates of a material
   * spread over places, in the name of one of its pins.
   */
  acrossPlaces: (coverage: string) => string
  /** "Place 1 of 2": a pickup place whose units are not counted. */
  placeOf: (index: number, total: number) => string
  /**
   * "Folding chair — pickup place 1 of 2: 6 rue des Mimosas, 10 available, Free" (`details`,
   * which leads with the place's address or town when known, may be empty).
   */
  placeName: (
    name: string,
    index: number,
    total: number,
    details: string
  ) => string
}

export type ResultPinProperties = {
  /** Stable across renders: `<slug>:<place index>`. */
  id: string
  slug: string
  /** Name of the material, cut to `PIN_NAME_MAX` characters: the title of its pin. */
  shortName: string
  /** Its cover picture (the thumbnail of the pin), null for a placeholder. */
  picture: string | null
  /**
   * Under the name: the price ("Free", "2 € / day") led, with dates, by what is free then
   * ("16/40 · Free") — or, at one place of a material spread over several, by its units there
   * ("10 here · Free", "Place 1 of 2 · Free" when they are not counted); null when nothing
   * is known.
   */
  detail: string | null
  /** "name, N available, price"; "name — pickup place 1 of 2: …" for a spread material. */
  ariaLabel: string
  relation: ViewerRelation
  /** Availability at the searched dates, `none` without dates: styles the pin. */
  coverage?: AvailabilityStatus | 'none'
  /** Rank of the result in the whole search (1-based, like its row), for the preview's telemetry. */
  rank: number
}

export type ResultPinFeature = Feature<Point, ResultPinProperties>
export type ResultPinCollection = FeatureCollection<Point, ResultPinProperties>

/** West, south, east, north. */
export type LngLatBox = [number, number, number, number]

/** Characters of a name a pin shows: a short card, not a banner, however long the name. */
export const PIN_NAME_MAX = 18

/**
 * The name cut to `max` characters, an ellipsis closing it: at the last word boundary when
 * one lies in the second half of the room, else mid-word (the row and the name say it whole).
 */
export const truncateName = (name: string, max = PIN_NAME_MAX): string => {
  const characters = [...name.trim().replace(/\s+/g, ' ')]
  if (characters.length <= max) {
    return characters.join('')
  }
  const room = characters.slice(0, max - 1).join('')
  // A space right after the room: it ends on a whole word already.
  const boundary = characters[max - 1] === ' ' ? -1 : room.lastIndexOf(' ')
  const kept = boundary >= (max - 1) / 2 ? room.slice(0, boundary) : room

  return `${kept.trimEnd()}…`
}

/**
 * One feature per pickup place of each hit, each a small card: the cover picture, the name,
 * then the price, led with dates by what is free then — or, for a material whose units are
 * spread over places, by its units at this one (`spreadPlaceText`). Hits without a valid
 * position are left out (they stay in the list). `firstRank` is the rank of the first hit
 * (page 2 of 24 starts at 25), so pins and rows rank alike.
 */
export const hitsToGeoJson = (
  hits: ReadonlyArray<MapHit>,
  labels: MapPinLabels,
  firstRank = 1
): ResultPinCollection => {
  const features: ResultPinFeature[] = []

  hits.forEach((hit, index) => {
    const positions = parsePositions(hit.positionsJson)
    const places = groupByPlace(positions)
    const counted = unitsArePlaced(positions, hit.available)
    const shortName = truncateName(hit.name)
    places.forEach(({ position, units, label }, placeIndex) => {
      const text =
        places.length > 1
          ? spreadPlaceText(hit, labels, {
              index: placeIndex + 1,
              total: places.length,
              units: counted ? units : null,
              label,
            })
          : singlePlaceText(hit, labels)

      features.push({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [position.lon, position.lat] },
        properties: {
          id: `${hit.slug}:${placeIndex}`,
          slug: hit.slug,
          shortName,
          picture: hit.picture || null,
          ...text,
          relation: hit.relation,
          coverage: hit.coverage?.status ?? 'none',
          rank: firstRank + index,
        },
      })
    })
  })

  return { type: 'FeatureCollection', features }
}

/** Box around every feature, null when there is none. */
export const featuresBounds = (
  collection: ResultPinCollection
): LngLatBox | null => {
  if (collection.features.length === 0) {
    return null
  }
  let [west, south, east, north] = [180, 90, -180, -90]
  for (const feature of collection.features) {
    const [lon, lat] = feature.geometry.coordinates
    west = Math.min(west, lon)
    east = Math.max(east, lon)
    south = Math.min(south, lat)
    north = Math.max(north, lat)
  }

  return [west, south, east, north]
}

/**
 * Identity of a result set: the map refits when it changes, not on every render. Regardless of
 * the order, which the availability at the dates may change on the same results.
 */
export const resultSetKey = (collection: ResultPinCollection): string =>
  collection.features
    .map((feature) => feature.properties.id)
    .sort()
    .join('|')
