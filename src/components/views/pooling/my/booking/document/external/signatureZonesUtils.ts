import type { TFunction } from 'i18next'

/** Seats of an external document: one community signatory (`owner:0`) and the borrower. */
export type PartyKey = 'owner:0' | 'borrower'
export type ZoneKind = 'text' | 'signature'
export type ZoneId = `${PartyKey}:${ZoneKind}`

/** Percentages of the page (top-left origin), page 1-based — the API's SignatureFieldLayout rect. */
export type Rect = { page: number; x: number; y: number; w: number; h: number }
export type ZoneSize = { w: number; h: number }
export type PercentPoint = { x: number; y: number }
export type Zones = Partial<Record<ZoneId, Rect>>

export type PartyBoxes = { text: Rect; signature: Rect }
/** Layout v2 sent to `placeBookingContractSignatureFields` and remembered per community. */
export type SignatureFieldLayout = {
  version: 2
  boxes: Partial<Record<PartyKey, PartyBoxes>>
}

export const PARTY_KEYS: readonly PartyKey[] = ['owner:0', 'borrower']
export const ZONE_KINDS: readonly ZoneKind[] = ['text', 'signature']
export const ZONE_IDS: readonly ZoneId[] = PARTY_KEYS.flatMap((party) =>
  ZONE_KINDS.map((kind): ZoneId => `${party}:${kind}`)
)

export const DEFAULT_SIZES: Readonly<Record<ZoneKind, ZoneSize>> = {
  text: { w: 35, h: 4 },
  signature: { w: 35, h: 9 },
}
/** Stricter than the API (2×1) so a zone stays grabbable and readable once rendered. */
export const MIN_ZONE_SIZE: Readonly<ZoneSize> = { w: 5, h: 2 }

const ZONE_LABEL_KEYS: Record<ZoneId, string> = {
  'owner:0:text': 'ownerText',
  'owner:0:signature': 'ownerSignature',
  'borrower:text': 'borrowerText',
  'borrower:signature': 'borrowerSignature',
}

export const zoneParty = (id: ZoneId): PartyKey =>
  id.startsWith('owner:0') ? 'owner:0' : 'borrower'
export const zoneKind = (id: ZoneId): ZoneKind =>
  id.endsWith(':text') ? 'text' : 'signature'

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max)
const finite = (value: number) => (Number.isFinite(value) ? value : 0)

/**
 * Works in hundredths of a percent so the layout stays tidy, and keeps `pos + size <= 100`
 * even after the float division (the API rejects anything past the edge).
 */
const fitAxis = (pos: number, size: number, minSize: number) => {
  const sizeHundredths = clamp(
    Math.round(finite(size) * 100),
    minSize * 100,
    10000
  )
  let posHundredths = clamp(
    Math.round(finite(pos) * 100),
    0,
    10000 - sizeHundredths
  )
  if (posHundredths / 100 + sizeHundredths / 100 > 100) posHundredths -= 1
  return { pos: posHundredths / 100 || 0, size: sizeHundredths / 100 }
}

export const clampRect = (rect: Rect): Rect => {
  const x = fitAxis(rect.x, rect.w, MIN_ZONE_SIZE.w)
  const y = fitAxis(rect.y, rect.h, MIN_ZONE_SIZE.h)
  const page = Number.isInteger(rect.page) && rect.page >= 1 ? rect.page : 1
  return { page, x: x.pos, y: y.pos, w: x.size, h: y.size }
}

export const defaultRectAt = (
  point: PercentPoint,
  size: ZoneSize,
  page: number
): Rect =>
  clampRect({
    page,
    x: point.x - size.w / 2,
    y: point.y - size.h / 2,
    w: size.w,
    h: size.h,
  })

/** Zones still to place, in placement order: community first, text before signature. */
export const requiredZoneIds = (parties: {
  owner: boolean
  borrower: boolean
}): ZoneId[] =>
  ZONE_IDS.filter((id) =>
    zoneParty(id) === 'owner:0' ? parties.owner : parties.borrower
  )

/** Nothing required means nothing to send, so it is never "complete". */
export const isComplete = (zones: Zones, required: readonly ZoneId[]) =>
  required.length > 0 && required.every((id) => zones[id] !== undefined)

/** Only parties with both zones placed make it into the layout: the API wants pairs. */
export const zonesToLayout = (
  zones: Zones,
  required: readonly ZoneId[] = ZONE_IDS
): { layout: SignatureFieldLayout; complete: boolean } => {
  const boxes: SignatureFieldLayout['boxes'] = {}
  for (const party of PARTY_KEYS) {
    if (!required.some((id) => zoneParty(id) === party)) continue
    const text = zones[`${party}:text`]
    const signature = zones[`${party}:signature`]
    if (text && signature) boxes[party] = { text, signature }
  }
  return {
    layout: { version: 2, boxes },
    complete: isComplete(zones, required),
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const parseRect = (value: unknown, numPages: number): Rect | null => {
  if (!isRecord(value)) return null
  const { page, x, y, w, h } = value
  if (![x, y, w, h].every((n) => typeof n === 'number' && Number.isFinite(n)))
    return null
  if (
    typeof page !== 'number' ||
    !Number.isInteger(page) ||
    page < 1 ||
    page > numPages
  ) {
    return null
  }
  return clampRect({
    page,
    x: x as number,
    y: y as number,
    w: w as number,
    h: h as number,
  })
}

/**
 * Tolerant reader for a stored layout (remembered per community, possibly for another
 * document): anything unreadable is dropped rather than failing the whole step.
 */
export const layoutToZones = (layout: unknown, numPages: number): Zones => {
  if (!isRecord(layout) || layout.version !== 2 || !isRecord(layout.boxes))
    return {}
  const zones: Zones = {}
  for (const party of PARTY_KEYS) {
    const boxes = layout.boxes[party]
    if (!isRecord(boxes)) continue
    for (const kind of ZONE_KINDS) {
      const rect = parseRect(boxes[kind], numPages)
      if (rect) zones[`${party}:${kind}`] = rect
    }
  }
  return zones
}

export const pointerToPercent = (
  clientX: number,
  clientY: number,
  overlay: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>
): PercentPoint => {
  if (overlay.width <= 0 || overlay.height <= 0) return { x: 0, y: 0 }
  return {
    x: clamp(((clientX - overlay.left) / overlay.width) * 100, 0, 100),
    y: clamp(((clientY - overlay.top) / overlay.height) * 100, 0, 100),
  }
}

export const zoneLabel = (id: ZoneId, t: TFunction): string =>
  t(`pooling.booking.externalDocument.zones.label.${ZONE_LABEL_KEYS[id]}`)

/** Accessible name of a zone: who signs, what, and where it sits. */
export const describeZone = (
  id: ZoneId,
  rect: Rect | undefined,
  t: TFunction
): string => {
  const zone = zoneLabel(id, t)
  if (!rect)
    return t('pooling.booking.externalDocument.zones.describe.unplaced', {
      zone,
    })
  return t('pooling.booking.externalDocument.zones.describe.placed', {
    zone,
    page: rect.page,
    x: Math.round(rect.x),
    y: Math.round(rect.y),
  })
}
