import {
  type CanonicalListSpec,
  LIST_OP_RULES,
  LIST_SPEC_VERSION,
  type ListFilter,
  type ListSort,
  type ListSpec,
  type ListWhere,
} from './listSpec'
import { isWhereGroup, makeWhere, whereNodes, whereOp } from './whereTree'

/**
 * The canonical form of a ListSpec: two specs are equal when their canonical JSON is the same
 * string. "This view was modified", "this URL is that saved view" and the key of a cached
 * counter all rest on it, here and in PHP (`ListSpec::toCanonicalJson()`), so the rules are the
 * contract's, to the letter — `back/src/Admin/List/README.md`, "Canonical form".
 *
 * Nothing here validates: untrusted input goes through `parseListSpec` first.
 */

/**
 * Orders two strings by Unicode code point, which is what `strcmp` does on UTF-8 in PHP.
 *
 * Not `a < b`: JavaScript compares UTF-16 code units, which puts an emoji (U+1F600, written
 * with the surrogate D83D) before a fullwidth letter (U+FF21). And never `localeCompare`: the
 * order must not depend on a locale.
 */
export function compareCodePoints(a: string, b: string): number {
  const shortest = Math.min(a.length, b.length)
  let index = 0

  while (index < shortest) {
    const left = a.codePointAt(index) as number
    const right = b.codePointAt(index) as number
    if (left !== right) return left < right ? -1 : 1
    // Equal code points take the same number of units on both sides.
    index += left > 0xffff ? 2 : 1
  }

  return a.length === b.length ? 0 : a.length < b.length ? -1 : 1
}

/**
 * The canonical order of clauses: by field, then by operator name, then by their values
 * compared one by one — a list that is the beginning of another comes first.
 */
export function compareFilters(a: ListFilter, b: ListFilter): number {
  const byField = compareCodePoints(a.field, b.field)
  if (byField !== 0) return byField

  const byOp = compareCodePoints(a.op, b.op)
  if (byOp !== 0) return byOp

  const shared = Math.min(a.values.length, b.values.length)
  for (let index = 0; index < shared; index++) {
    const byValue = compareCodePoints(a.values[index], b.values[index])
    if (byValue !== 0) return byValue
  }

  return a.values.length - b.values.length
}

/**
 * A clause with its keys in the contract's order and, for a set operator (`in`, `not_in`), its
 * values deduplicated and sorted. The two bounds of `between` are kept as given.
 */
function canonicalFilter(filter: ListFilter): ListFilter {
  const values = LIST_OP_RULES[filter.op].set
    ? [...new Set(filter.values)].sort(compareCodePoints)
    : [...filter.values]

  return { field: filter.field, op: filter.op, values }
}

/** Clauses normalised, sorted and written once. */
function canonicalFilters(list: readonly ListFilter[]): ListFilter[] {
  const filters: ListFilter[] = []
  for (const filter of list.map(canonicalFilter).sort(compareFilters)) {
    const previous = filters[filters.length - 1]
    if (!previous || compareFilters(previous, filter) !== 0)
      filters.push(filter)
  }
  return filters
}

/**
 * A group of the tree in canonical order: its clauses first, as `filters` orders them, then its
 * groups, by their canonical JSON compared by code point; a node repeated word for word is
 * written once. Nothing is flattened: a group of one node stays a group.
 */
export function canonicaliseWhere(group: ListWhere): ListWhere {
  const nodes = whereNodes(group)
  const clauses = canonicalFilters(
    nodes.filter((node): node is ListFilter => !isWhereGroup(node))
  )
  const groups = new Map<string, ListWhere>()
  for (const node of nodes) {
    if (!isWhereGroup(node)) continue
    const canonical = canonicaliseWhere(node)
    const key = JSON.stringify(canonical)
    if (!groups.has(key)) groups.set(key, canonical)
  }
  const sortedGroups = [...groups.keys()]
    .sort(compareCodePoints)
    .map((key) => groups.get(key) as ListWhere)
  return makeWhere(whereOp(group), [...clauses, ...sortedGroups])
}

/**
 * The spec in canonical order, in its full form: clauses normalised, sorted and written once,
 * keys in the contract's order. Strings are untouched, and the order that means something
 * (`sort`, `columns`) is kept. Idempotent.
 */
export function canonicalise(spec: ListSpec): ListSpec {
  // The list is a conjunction: a clause repeated word for word adds nothing.
  const filters = canonicalFilters(spec.filters)

  return {
    v: LIST_SPEC_VERSION,
    entity: spec.entity,
    search: spec.search,
    includeDemo: spec.includeDemo,
    filters,
    where: spec.where ? canonicaliseWhere(spec.where) : null,
    sort: spec.sort.map(({ field, dir }): ListSort => ({ field, dir })),
    groupBy: spec.groupBy,
    columns: spec.columns ? [...spec.columns] : null,
  }
}

/**
 * The canonical form as an object: the keys of `canonicalise`, minus every one at its default.
 * `v` and `entity` are always written; inside a clause `values` always is (`[]` for
 * `is_empty`), and inside a sort key `dir` always is.
 */
export function toCanonicalForm(spec: ListSpec): CanonicalListSpec {
  const {
    v,
    entity,
    search,
    includeDemo,
    filters,
    where,
    sort,
    groupBy,
    columns,
  } = canonicalise(spec)

  return {
    v,
    entity,
    ...(search !== '' ? { search } : {}),
    ...(includeDemo ? { includeDemo } : {}),
    ...(filters.length > 0 ? { filters } : {}),
    ...(where !== null ? { where } : {}),
    ...(sort.length > 0 ? { sort } : {}),
    ...(groupBy !== null ? { groupBy } : {}),
    ...(columns !== null ? { columns } : {}),
  }
}

/**
 * The canonical form as compact JSON. The string itself is what gets compared, stored as a key
 * or hashed, and it is the same one PHP writes.
 */
export function toCanonicalJson(spec: ListSpec): string {
  return JSON.stringify(toCanonicalForm(spec))
}

/** Tells two specs apart by what they show, not by how they were written. */
export function isSameSpec(a: ListSpec, b: ListSpec): boolean {
  return toCanonicalJson(a) === toCanonicalJson(b)
}
