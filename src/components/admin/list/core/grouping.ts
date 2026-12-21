import type { ListEntityConfig, ListFieldConfig } from './entityConfig'

/**
 * Grouping a list — `back/src/Admin/List/README.md`, "Sort and grouping". The server compiles
 * `groupBy` as the leading sort key, so the rows of one value come together; the page inserts a
 * header row wherever the value changes. Pages are offsets: a group may start on one page and
 * end on the next, so a header states the group's total (from the counters) beside the rows the
 * page holds of it, never the page's count as if it were the group's.
 */

/** The fields the list may be grouped by: facetable and sortable on the server. */
export function groupableFields<Row>(
  config: ListEntityConfig<Row>
): ListFieldConfig<Row>[] {
  return config.fields.filter((field) => field.groupable)
}

/**
 * The value of a row on the grouped field, as a clause and a facet write it: `"true"`,
 * `"Lille"`, or `null` for none (the empty string included, as in the facets' `null` bucket).
 */
export function groupKeyOf<Row>(
  field: ListFieldConfig<Row>,
  row: Row
): string | null {
  const raw = field.value?.(row)
  if (raw === null || raw === undefined || raw === '') return null
  return String(raw)
}

/** Where a group starts on the page. */
export interface ListGroupStart {
  /** The index, in the page, of the group's first row. */
  readonly index: number
  readonly key: string | null
  /** How many rows of the page belong to it. */
  readonly countOnPage: number
}

/** The groups of a page, in order: the first row starts one, then every change of value. */
export function groupStarts<Row>(
  rows: readonly Row[],
  keyOf: (row: Row) => string | null
): ListGroupStart[] {
  const starts: { index: number; key: string | null; countOnPage: number }[] =
    []
  rows.forEach((row, index) => {
    const key = keyOf(row)
    const current = starts[starts.length - 1]
    if (current && current.key === key) current.countOnPage += 1
    else starts.push({ index, key, countOnPage: 1 })
  })
  return starts
}

/**
 * The total of a group, from the facet of the grouped field under the same spec. A facet keeps
 * the 50 most frequent values: a rarer one has no total, which the header then leaves out.
 */
export function groupTotal(
  buckets:
    | readonly { readonly value: string | null; readonly count: number }[]
    | undefined,
  key: string | null
): number | undefined {
  return buckets?.find((bucket) => bucket.value === key)?.count
}
