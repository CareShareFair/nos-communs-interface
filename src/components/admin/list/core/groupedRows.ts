import { groupStarts } from './grouping'

/**
 * A list grouped by a multi-valued field (`back/src/Admin/List/README.md`, "Grouped by a
 * multi-valued field"): the server pages (row, group) pairs, so a user in two communities is a
 * row of each; the page then reads the rows by identifier and shows them in the pairs' order.
 */

/** One pair of a page: `groupValue` null for the rows in no group, listed last. */
export interface GroupedPair {
  readonly groupValue: string | null
  readonly groupLabel: string | null
  /** The row's uuid (not its GraphQL IRI). */
  readonly id: string
}

/** A group present on the page, with its rows under the whole spec. */
export interface GroupedGroup {
  readonly value: string | null
  readonly label: string | null
  readonly count: number
}

/** The server caps `first` at 200 and an `id in` clause at 50 values. */
export const GROUPED_PAGE_MAX = 200
export const ID_CLAUSE_MAX = 50

const parseList = (json: string | undefined): unknown[] => {
  if (!json) return []
  try {
    const parsed: unknown = JSON.parse(json)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const isNullableString = (value: unknown): value is string | null =>
  value === null || typeof value === 'string'

export function parseGroupedPairs(json: string | undefined): GroupedPair[] {
  return parseList(json).filter(
    (item): item is GroupedPair =>
      !!item &&
      typeof item === 'object' &&
      typeof (item as GroupedPair).id === 'string' &&
      isNullableString((item as GroupedPair).groupValue) &&
      isNullableString((item as GroupedPair).groupLabel ?? null)
  )
}

export function parseGroupedGroups(json: string | undefined): GroupedGroup[] {
  return parseList(json).filter(
    (item): item is GroupedGroup =>
      !!item &&
      typeof item === 'object' &&
      typeof (item as GroupedGroup).count === 'number' &&
      isNullableString((item as GroupedGroup).value)
  )
}

/** The distinct ids of a page, in order of first appearance. */
export function distinctIds(pairs: readonly GroupedPair[]): string[] {
  return [...new Set(pairs.map(({ id }) => id))]
}

/** `items` cut in slices of at most `size`. */
export function chunks<T>(items: readonly T[], size: number): T[][] {
  const result: T[][] = []
  for (let start = 0; start < items.length; start += size)
    result.push(items.slice(start, start + size))
  return result
}

/** The key of a displayed row: a user shown in two groups is two rows of the table. */
export const pairRowKey = (groupValue: string | null, id: string): string =>
  `${groupValue ?? ''}\u0000${id}`

export interface GroupedHeader {
  readonly index: number
  readonly value: string | null
  readonly label: string | null
  readonly total: number | undefined
  readonly countOnPage: number
}

/**
 * Where each group starts among the displayed rows, with its total from `groupsJson` — the
 * whole list's, so a group cut between two pages keeps its full count on both.
 */
export function groupedHeaders(
  rows: readonly {
    readonly groupValue?: string | null
    readonly groupLabel?: string | null
  }[],
  groups: readonly GroupedGroup[]
): GroupedHeader[] {
  return groupStarts(rows, (row) => row.groupValue ?? null).map((start) => {
    const group = groups.find(({ value }) => value === start.key)
    return {
      index: start.index,
      value: start.key,
      label: group?.label ?? rows[start.index].groupLabel ?? null,
      total: group?.count,
      countOnPage: start.countOnPage,
    }
  })
}
