import type { Feature, FeatureCollection, Point } from 'geojson'
import type { Map as MapLibreMap, SymbolLayerSpecification } from 'maplibre-gl'

// Type only: `seatGroups.ts` reads `SEAT_SIZE` here, a value import back would be a cycle.
import type { SeatGroup } from './seatGroups'

/**
 * Canvas layers of the seats of communities, pure (no React, no map). Their avatars are HTML
 * markers (`seatElement`, named buttons), but their names are drawn by the engine as symbols, so
 * that its placement keeps them from piling up on each other or on an avatar. The engine places
 * the layers from the top down, each one giving way to what is above it: the room of the
 * avatars (`seatSlotLayer`) is claimed by invisible symbols above the names, and a map with
 * markers of its own above the seats claims theirs the same way (the search's
 * `resultsClaimLayer`).
 */

export const SEATS_SOURCE = 'map-seats'
/** The room of each avatar, claimed above the names. */
export const SEAT_SLOT_LAYER = 'map-seats-slot'
export const SEAT_LABEL_LAYER = 'map-seats-label'
export const SEAT_SLOT_IMAGE = 'map-seat-slot'
/** Size of a seat's avatar (CSS px): `seatElement` and the slot it claims agree on it. */
export const SEAT_SIZE = 28
/** Zoomed out further (a region, the country), a seat is its avatar only. */
export const SEAT_LABEL_MIN_ZOOM = 9
/** Font of the default style (OpenFreeMap), when the style's own cannot be read. */
const DEFAULT_TEXT_FONT = ['Noto Sans Regular']

export type SeatProperties = { id: string; name: string; count: number }
export type SeatFeature = Feature<Point, SeatProperties>
export type SeatCollection = FeatureCollection<Point, SeatProperties>

/** What the map writes beside a group's avatar: its first name, and how many more it stands for. */
export const seatGroupLabel = ({ seats }: SeatGroup): string =>
  seats.length > 1 ? `${seats[0].name} +${seats.length - 1}` : seats[0].name

/** The groups of seats (`seatGroups.ts`) as point features, named as the map writes them. */
export const seatsToGeoJson = (
  groups: ReadonlyArray<SeatGroup>
): SeatCollection => ({
  type: 'FeatureCollection',
  features: groups.map((group): SeatFeature => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [group.lng, group.lat] },
    properties: {
      id: group.key,
      name: seatGroupLabel(group),
      count: group.seats.length,
    },
  })),
})

/** A transparent square the size of an avatar: its room in the placement, nothing drawn. */
export const seatSlotImage = (size = SEAT_SIZE) => ({
  width: size,
  height: size,
  data: new Uint8Array(size * size * 4),
})

const isFontStack = (font: unknown): font is string[] =>
  Array.isArray(font) &&
  font.length > 0 &&
  font.every((name) => typeof name === 'string')

/**
 * The font stack most of the style's own labels use, so the names load with glyphs the style
 * serves (each style has its own) and look like its place names rather
 * than like its first layer (an italic one, for the rivers); the default style's when none can be read.
 */
export const styleTextFont = (map: Pick<MapLibreMap, 'getStyle'>): string[] => {
  const uses = new Map<string, { font: string[]; count: number }>()
  for (const layer of map.getStyle()?.layers ?? []) {
    const font: unknown = layer.type === 'symbol' && layer.layout?.['text-font']
    if (!isFontStack(font)) {
      continue
    }
    const key = font.join('|')
    const use = uses.get(key) ?? { font, count: 0 }
    use.count += 1
    uses.set(key, use)
  }
  let best: { font: string[]; count: number } | null = null
  for (const use of uses.values()) {
    if (!best || use.count > best.count) {
      best = use
    }
  }

  return best?.font ?? DEFAULT_TEXT_FONT
}

/** Colours the engine paints with; one left out keeps the engine's default. */
export type MapColors = { text?: string; halo?: string }

/** What the engine's colour parser reads: hex, rgb(a) and hsl(a), not oklch. */
const MAP_COLOR = /^(#[0-9a-f]{3,8}|rgba?\(|hsla?\()/i

/**
 * The colour a theme token resolves to on `element`, read off a probe that wears it (the
 * computed colour is always resolved, whatever the token chains to); null when it is not one
 * the engine reads.
 */
const resolveToken = (element: HTMLElement, token: string): string | null => {
  const probe = document.createElement('span')
  probe.style.color = `var(${token})`
  element.append(probe)
  try {
    const value = getComputedStyle(probe).color.trim()

    return MAP_COLOR.test(value) ? value : null
  } finally {
    probe.remove()
  }
}

/**
 * Colours of the names, from the theme in force on the map's container: the text colour of
 * the page (the brand of a white-label network and the dark mode apply), the panel background
 * as halo.
 */
export const readMapColors = (element: HTMLElement): MapColors => {
  const text = resolveToken(element, '--chakra-colors-fg')
  const halo = resolveToken(element, '--chakra-colors-bg-panel')

  return { ...(text ? { text } : {}), ...(halo ? { halo } : {}) }
}

/**
 * The room of each avatar: always placed (the avatar is always drawn), never drawn here,
 * registered so the names under it stay clear of every avatar.
 */
export const seatSlotLayer = (): SymbolLayerSpecification => ({
  id: SEAT_SLOT_LAYER,
  type: 'symbol',
  source: SEATS_SOURCE,
  layout: {
    'icon-image': SEAT_SLOT_IMAGE,
    'icon-allow-overlap': true,
    'icon-ignore-placement': false,
    'icon-padding': 2,
  },
  paint: { 'icon-opacity': 0 },
})

/**
 * The name of each seat beside its avatar from a regional zoom, where there is room: never
 * over another name, an avatar or a pin, and left out when no side of the avatar is free.
 * Short names first: more of them fit.
 */
export const seatLabelLayer = (
  font: string[],
  colors: MapColors
): SymbolLayerSpecification => ({
  id: SEAT_LABEL_LAYER,
  type: 'symbol',
  source: SEATS_SOURCE,
  minzoom: SEAT_LABEL_MIN_ZOOM,
  layout: {
    'text-field': ['get', 'name'],
    'text-font': font,
    'text-size': 12,
    // Wrapped (in ems): a long name stays a narrow label.
    'text-max-width': 9,
    'text-variable-anchor': ['left', 'right', 'top', 'bottom'],
    // Clear of the avatar's slot (half its size and the paddings of both), in ems of the text.
    'text-radial-offset': 1.9,
    'text-justify': 'auto',
    'text-allow-overlap': false,
    'text-ignore-placement': false,
    // The avatar (an HTML marker) always shows: the name is the optional part.
    'text-optional': true,
    'text-padding': 2,
    'symbol-sort-key': ['length', ['get', 'name']],
  },
  paint: {
    ...(colors.text ? { 'text-color': colors.text } : {}),
    ...(colors.halo ? { 'text-halo-color': colors.halo } : {}),
    'text-halo-width': 1.5,
    'text-halo-blur': 0.5,
  },
})
