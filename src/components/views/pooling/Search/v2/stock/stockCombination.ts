import type {
  SearchMaterialsV2QueryVariables,
  SearchStockCombinationQueryVariables,
} from '@/graphql/api/generated'

import { isAskablePeriod } from '../results/availabilityBatch'
import { toSearchFacetsVariables } from '../searchArgs'
import type { SearchState } from '../searchParams'

/**
 * How to gather the quantity looked for (`materialStockCombination`, US-26): the pickups whose
 * loop from the search centre is the shortest (5 km more per extra stop), then the cheapest
 * among the near-equal ones. Pure, so the API contract and the choice of the banner are tested
 * on their own.
 */

export type StockLenderKind = 'circle' | 'user' | 'unknown'

export type StockLender = { label: string | null; kind: StockLenderKind }

/** A material that has every unit needed on its own. */
export type StockSingle = {
  materialId: string
  slug: string
  name: string
  availableQty: number
  /** From the search centre; null when the material or the centre has no position. */
  distanceKm: number | null
  lender: StockLender
}

/** A line of the combination: `take` units of one material. */
export type StockLine = StockSingle & {
  take: number
  /** The borrower's daily price of one unit; null when the material is not priced by day. */
  unitDailyCents: number | null
  isFree: boolean
}

/** The best option with a single pickup, when the combination kept is another one. */
export type StockAlternative = StockLine & {
  /** The round trip to it from the search centre; null when unknown. */
  tourKm: number | null
}

export type StockCombination = {
  needed: number
  covered: boolean
  missing: number
  /** Nearest first. */
  singles: StockSingle[]
  /** In visiting order of the loop (the lines without a place last). */
  lines: StockLine[]
  /**
   * The loop centre → every pickup → centre, as the crow flies, without the penalty of the extra
   * stops; null when a line or the centre has no place, or the API predates it.
   */
  tourKm: number | null
  alternative: StockAlternative | null
  pickups: number
  maxDistanceKm: number | null
  /** Null when there is no line, or a line has no daily price. */
  totalDailyCents: number | null
  computedOn: { candidates: number; from: string | null; to: string | null }
}

/**
 * - `single`: at least one lender has everything (green);
 * - `combined`: nobody has it alone, several lenders do together (yellow);
 * - `insufficient`: even together they fall short (red).
 */
export type StockNeedKind = 'single' | 'combined' | 'insufficient'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0

const numberOrNull = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null

const stringOrNull = (value: unknown): string | null =>
  typeof value === 'string' && value !== '' ? value : null

const LENDER_KINDS: ReadonlyArray<string> = ['circle', 'user', 'unknown']

const toLender = (value: unknown): StockLender => {
  const lender = isRecord(value) ? value : {}

  return {
    label: stringOrNull(lender.label),
    kind: LENDER_KINDS.includes(lender.kind as string)
      ? (lender.kind as StockLenderKind)
      : 'unknown',
  }
}

const toSingle = (value: unknown): StockSingle | null => {
  if (!isRecord(value)) {
    return null
  }
  const { materialId, slug, name, availableQty } = value
  if (
    typeof materialId !== 'string' ||
    typeof slug !== 'string' ||
    typeof name !== 'string' ||
    !isCount(availableQty)
  ) {
    return null
  }

  return {
    materialId,
    slug,
    name,
    availableQty,
    distanceKm: numberOrNull(value.distanceKm),
    lender: toLender(value.lender),
  }
}

const toLine = (value: unknown): StockLine | null => {
  const single = toSingle(value)
  if (!single || !isRecord(value) || !isCount(value.take) || value.take < 1) {
    return null
  }
  const unitDailyCents = isCount(value.unitDailyCents)
    ? value.unitDailyCents
    : null

  return {
    ...single,
    take: value.take,
    unitDailyCents,
    isFree: value.isFree === true || unitDailyCents === 0,
  }
}

const toAlternative = (value: unknown): StockAlternative | null => {
  const line = toLine(value)

  return line && isRecord(value)
    ? { ...line, tourKm: numberOrNull(value.tourKm) }
    : null
}

const listOf = <T>(value: unknown, read: (item: unknown) => T | null): T[] =>
  Array.isArray(value)
    ? value.map(read).filter((item): item is T => item !== null)
    : []

/** `combinationJson` read; null when it is unreadable. */
export const parseStockCombination = (
  json: string | null | undefined
): StockCombination | null => {
  if (!json) {
    return null
  }
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch {
    return null
  }
  if (!isRecord(data) || !isCount(data.needed) || data.needed < 1) {
    return null
  }
  const lines = listOf(data.lines, toLine)
  const computedOn = isRecord(data.computedOn) ? data.computedOn : {}
  const taken = lines.reduce((sum, line) => sum + line.take, 0)
  const missing = isCount(data.missing)
    ? data.missing
    : Math.max(0, data.needed - taken)

  return {
    needed: data.needed,
    covered: data.covered === true && missing === 0,
    missing,
    singles: listOf(data.singles, toSingle),
    lines,
    tourKm: numberOrNull(data.tourKm),
    alternative: toAlternative(data.alternative),
    pickups: lines.length,
    maxDistanceKm: numberOrNull(data.maxDistanceKm),
    totalDailyCents: isCount(data.totalDailyCents)
      ? data.totalDailyCents
      : null,
    computedOn: {
      candidates: isCount(computedOn.candidates) ? computedOn.candidates : 0,
      from: stringOrNull(computedOn.from),
      to: stringOrNull(computedOn.to),
    },
  }
}

/** The daily total of lines; null when one of them is not priced by day. */
const dailyTotal = (lines: StockLine[]): number | null =>
  lines.some((line) => line.unitDailyCents === null)
    ? null
    : lines.reduce((sum, line) => sum + line.take * line.unitDailyCents!, 0)

/**
 * The combination without the lines the person left out of the dialog (COM-279): what is still
 * taken, how many pickups, the farthest and the daily total are counted again, and `covered`
 * and `missing` say whether the lines kept still gather the need. The loop is no longer the one
 * the API measured: its length is dropped (the recap says the farthest instead). Unchanged
 * when nothing is
 * left out, so that the dialog keeps the API's figures as they came.
 */
export const withoutLines = (
  combination: StockCombination,
  excluded: ReadonlySet<string>
): StockCombination => {
  if (excluded.size === 0) {
    return combination
  }
  const lines = combination.lines.filter(
    (line) => !excluded.has(line.materialId)
  )
  const taken = lines.reduce((sum, line) => sum + line.take, 0)
  const missing = Math.max(0, combination.needed - taken)
  const distances = lines
    .map((line) => line.distanceKm)
    .filter((km): km is number => km !== null)

  return {
    ...combination,
    lines,
    tourKm: null,
    pickups: lines.length,
    covered: missing === 0 && lines.length > 0,
    missing,
    maxDistanceKm: distances.length > 0 ? Math.max(...distances) : null,
    totalDailyCents: lines.length > 0 ? dailyTotal(lines) : null,
  }
}

/**
 * The banner a combination calls for; null when there is nothing to say (no candidate at all:
 * an anonymous viewer, or no result). Green when the combination kept is a single pickup: a
 * material that has every unit may lose to several nearer ones, so `singles` alone no longer
 * says it.
 */
export const stockNeedKind = (
  combination: StockCombination | null
): StockNeedKind | null => {
  if (!combination || combination.computedOn.candidates === 0) {
    return null
  }
  if (combination.covered && combination.lines.length === 1) {
    return 'single'
  }

  return combination.covered ? 'combined' : 'insufficient'
}

/** The quantity of the URL calls for a combination: more than one unit. */
export const needsStock = (qty: number | null | undefined): qty is number =>
  typeof qty === 'number' && qty > 1

/**
 * Variables of `materialStockCombination` for a search: its scope and criteria (as the facets
 * take them, without page nor sort), the quantity looked for and, when the availability can be
 * asked over them, the dates. Null when one unit is looked for: no banner then.
 */
export const stockCombinationVariables = (
  variables: SearchMaterialsV2QueryVariables,
  { from, to, qty }: Pick<SearchState, 'from' | 'to' | 'qty'>
): SearchStockCombinationQueryVariables | null => {
  // Without words, the results mix every kind of material: gathering their units would make
  // no sense, and the search is too loose to tell a stock need.
  if (!needsStock(qty) || !variables.searchTerms.trim()) {
    return null
  }
  const { circleSlugs, ...criteria } = toSearchFacetsVariables(variables)
  const combination: SearchStockCombinationQueryVariables = {
    ...criteria,
    quantity: qty,
  }
  if (Array.isArray(circleSlugs) && circleSlugs.length > 0) {
    combination.circleSlugs = circleSlugs.map(String)
  }
  if (from && isAskablePeriod({ from, to })) {
    combination.startDate = from
    combination.endDate = to ?? from
  }

  return combination
}
