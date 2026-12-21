import type { ListFacetBucket } from '../useListCount'
import type { ValueOption } from './ValueCheckboxes'

/** A facet holds at most this many values per field (`adminListFacets`). */
export const FACET_MAX_VALUES = 50

/** Lower case, accents dropped: « Gétigné » matches « getigne ». */
export const foldText = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase()

type Counted = ListFacetBucket & { value: string }

const countedOf = (buckets: readonly ListFacetBucket[] | undefined) =>
  (buckets ?? []).filter((bucket): bucket is Counted => bucket.value !== null)

/**
 * The values offered by a looked-up field's filter, in order: those matching the search with
 * their count (the server's answer to the search once it is in, the counted values filtered
 * here meanwhile), most frequent first; then the values already checked that neither list
 * holds, so a checked value never disappears.
 *
 * A value missing from a complete facet has no row (0); missing from a full one (50 values, the
 * server's cap), its count is unknown.
 */
export function valueOptions({
  buckets,
  searched,
  selected,
  labels,
  search,
}: {
  /** The facet without search: the most frequent values, and the rows without any. */
  buckets: readonly ListFacetBucket[] | undefined
  /** The facet narrowed by the server to `search`; undefined while none is in. */
  searched?: readonly ListFacetBucket[]
  selected: readonly string[]
  labels: Readonly<Record<string, string>>
  search: string
}): ValueOption[] {
  const needle = foldText(search.trim())
  const counted = countedOf(buckets)
  const found = countedOf(searched)
  const facetComplete =
    buckets !== undefined && counted.length < FACET_MAX_VALUES
  const countOf = (value: string): number | undefined => {
    const bucket =
      found.find((item) => item.value === value) ??
      counted.find((item) => item.value === value)
    if (bucket) return bucket.count
    return facetComplete ? 0 : undefined
  }

  const options: ValueOption[] = []
  const seen = new Set<string>()
  const push = (value: string, label: string) => {
    if (seen.has(value)) return
    seen.add(value)
    options.push({ value, label, count: countOf(value) })
  }

  const matching =
    needle !== '' && searched !== undefined
      ? found
      : counted.filter(
          (bucket) =>
            needle === '' ||
            foldText(bucket.label ?? bucket.value).includes(needle)
        )
  for (const bucket of matching)
    push(bucket.value, bucket.label ?? bucket.value)
  for (const value of selected)
    push(
      value,
      labels[value] ??
        counted.find((bucket) => bucket.value === value)?.label ??
        value
    )
  return options
}

/** The count of the rows without any value: the facet's `null` bucket. */
export function emptyCount(
  buckets: readonly ListFacetBucket[] | undefined
): number | undefined {
  if (buckets === undefined) return undefined
  return buckets.find((bucket) => bucket.value === null)?.count ?? 0
}
