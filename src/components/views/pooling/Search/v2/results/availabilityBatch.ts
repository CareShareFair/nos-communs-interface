import type { SearchAvailabilityBatchQueryVariables } from '@/graphql/api/generated'

import type { SearchState } from '../searchParams'

/**
 * Availability of a page of results at the searched dates (`materialAvailabilityBatch`,
 * US-22): an indication on each row and pin — covers, partial, unavailable — never a filter.
 * Pure, so the API contract and the pills are tested on their own.
 */

export type AvailabilityStatus =
  'covers' | 'partial' | 'unavailable' | 'unknown'

export type AvailabilityItem = {
  /** The identifier as sent: the search hit's `id`. */
  materialId: string
  /** Fewest units free on a day of the period; null without a start date. */
  availableQuantity: number | null
  /** Bookable units of the material. */
  capacity: number
  status: AvailabilityStatus
}

/** Ids the API answers at once (`materialAvailabilityBatch` refuses more). */
export const AVAILABILITY_BATCH_MAX = 50

/** Longest period the API accepts, both days counted. */
export const MAX_PERIOD_DAYS = 366

export type AvailabilityCriteria = Pick<SearchState, 'from' | 'to' | 'qty'>

const STATUSES: ReadonlyArray<AvailabilityStatus> = [
  'covers',
  'partial',
  'unavailable',
  'unknown',
]

const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / 86_400_000

/** Days of `from`–`to`, both counted. */
const periodDays = (from: string, to: string) =>
  dayNumber(to) - dayNumber(from) + 1

/**
 * Whether the availability can be asked over the dates: a start date (an end alone means
 * nothing), and a period the API accepts — its end, the start by default, not before its start
 * and at most 366 days. Otherwise the results show their units as without dates.
 */
export const isAskablePeriod = ({
  from,
  to,
}: Pick<SearchState, 'from' | 'to'>): boolean => {
  if (!from) {
    return false
  }
  const days = periodDays(from, to ?? from)

  return Number.isFinite(days) && days >= 1 && days <= MAX_PERIOD_DAYS
}

/** The period runs over the 366 days the availability is told for. */
export const isPeriodTooLong = ({
  from,
  to,
}: Pick<SearchState, 'from' | 'to'>): boolean =>
  !!from && !!to && periodDays(from, to) > MAX_PERIOD_DAYS

/**
 * Variables of the batch for the ids of a page, or null when nothing is to be asked: no result,
 * or dates the availability cannot be asked over (`isAskablePeriod`).
 */
export const availabilityBatchVariables = (
  ids: ReadonlyArray<string>,
  { from, to, qty }: AvailabilityCriteria
): SearchAvailabilityBatchQueryVariables | null => {
  if (!from || !isAskablePeriod({ from, to })) {
    return null
  }
  const endDate = to ?? from
  const materialIds = Array.from(new Set(ids.filter(Boolean))).slice(
    0,
    AVAILABILITY_BATCH_MAX
  )
  if (materialIds.length === 0) {
    return null
  }

  return { materialIds, startDate: from, endDate, quantity: qty ?? 1 }
}

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0

const toItem = (value: unknown): AvailabilityItem | null => {
  if (!value || typeof value !== 'object') {
    return null
  }
  const entry = value as Record<string, unknown>
  const { materialId, availableQuantity, capacity, status } = entry
  if (
    typeof materialId !== 'string' ||
    !STATUSES.includes(status as AvailabilityStatus) ||
    !isCount(capacity) ||
    !(availableQuantity === null || isCount(availableQuantity))
  ) {
    return null
  }

  return {
    materialId,
    availableQuantity,
    capacity,
    status: status as AvailabilityStatus,
  }
}

/**
 * `itemsJson` by material id. Anything malformed reads as absent, and an absent material (out
 * of scope, unknown) is shown as "availability unknown".
 */
export const parseAvailabilityItems = (
  json: string | null | undefined
): ReadonlyMap<string, AvailabilityItem> => {
  const items = new Map<string, AvailabilityItem>()
  if (!json) {
    return items
  }
  try {
    const parsed: unknown = JSON.parse(json)
    if (Array.isArray(parsed)) {
      for (const value of parsed) {
        const item = toItem(value)
        if (item) {
          items.set(item.materialId, item)
        }
      }
    }
  } catch {
    // An unreadable answer: every material reads as unknown.
  }

  return items
}

/** The availability of a page of results, as `useAvailabilityBatch` hands it out. */
export type AvailabilityIndex = {
  /** A start date is set: rows and pins tell the availability instead of the units. */
  active: boolean
  /** The answer for the current ids is on its way. */
  pending: boolean
  /** Units looked for (`qty`, 1 by default). */
  quantity: number
  byId: ReadonlyMap<string, AvailabilityItem>
}

export const NO_AVAILABILITY: AvailabilityIndex = {
  active: false,
  pending: false,
  quantity: 1,
  byId: new Map(),
}

/** Status of a result: unknown when the answer left it out (or none came). */
export const availabilityStatusOf = (
  index: AvailabilityIndex,
  id: string
): AvailabilityStatus => index.byId.get(id)?.status ?? 'unknown'

export type CoverageTone = 'success' | 'warning' | 'danger' | 'muted'

/**
 * The pill of a result: green "40 available" ("Available" for a single unit), yellow
 * "16 of 40", red, grey.
 */
export type CoveragePill = {
  status: AvailabilityStatus
  tone: CoverageTone
  label: string
  /** Text of its map pin's count: "40", "16/40", "0"; null when unknown or a single unit. */
  short: string | null
}

type Translate = (key: string, options?: Record<string, unknown>) => string

const KEY = 'pooling.search.v2.result.coverage'

const TONES: Record<AvailabilityStatus, CoverageTone> = {
  covers: 'success',
  partial: 'warning',
  unavailable: 'danger',
  unknown: 'muted',
}

/** Pill of a result for the quantity looked for. */
export const coveragePill = (
  item: AvailabilityItem | undefined,
  quantity: number,
  t: Translate
): CoveragePill => {
  const status = item?.status ?? 'unknown'
  const available = item?.availableQuantity ?? null
  const tone = TONES[status]

  // A single unit is free or not: "1 available" would tell nothing more.
  if (status === 'covers' && item && item.capacity <= 1) {
    return { status, tone, label: t(`${KEY}.single`), short: null }
  }
  if (status === 'covers' && available !== null) {
    return {
      status,
      tone,
      label: t(`${KEY}.covers`, { count: available }),
      short: String(available),
    }
  }
  if (status === 'partial' && available !== null) {
    return {
      status,
      tone,
      label: t(`${KEY}.partial`, { count: available, quantity }),
      short: `${available}/${quantity}`,
    }
  }
  if (status === 'unavailable') {
    return { status, tone, label: t(`${KEY}.unavailable`), short: '0' }
  }

  return {
    status: 'unknown',
    tone: 'muted',
    label: t(`${KEY}.unknown`),
    short: null,
  }
}

/** Pill of a result in `index`, null when no date is set or while the answer is on its way. */
export const resultCoverage = (
  index: AvailabilityIndex,
  id: string,
  t: Translate
): CoveragePill | null =>
  index.active && !index.pending
    ? coveragePill(index.byId.get(id), index.quantity, t)
    : null

const RANKS: Record<AvailabilityStatus, number> = {
  covers: 0,
  partial: 1,
  unavailable: 2,
  unknown: 2,
}

/**
 * "Relevance" with dates: the results of the page that cover the need come first, then the
 * partial ones, each group in the API's order. Only the current page is reordered — the
 * availability is computed for it alone. The same array is returned when nothing moves.
 */
export const orderByCoverage = <T extends { id: string }>(
  materials: ReadonlyArray<T>,
  index: AvailabilityIndex
): ReadonlyArray<T> => {
  if (!index.active || index.pending || index.byId.size === 0) {
    return materials
  }
  const rank = (material: T) => RANKS[availabilityStatusOf(index, material.id)]
  const ordered = materials
    .map((material, position) => ({ material, position }))
    .sort(
      (a, b) => rank(a.material) - rank(b.material) || a.position - b.position
    )
    .map(({ material }) => material)

  return ordered.every((material, position) => material === materials[position])
    ? materials
    : ordered
}
