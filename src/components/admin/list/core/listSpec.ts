/**
 * ListSpec v1: the description of an admin list — which entity, which rows, in what order.
 *
 * The same JSON is the URL state of a list, a saved view, the argument of the server query, of
 * its counters and of the export, and the argument of the assistant's read tools. The contract
 * (shape, operators, bounds, canonical form, violation codes) is written in the back
 * repository, `back/src/Admin/List/README.md`; this file is its TypeScript shape and mirrors
 * `back/src/Admin/List/Spec/`. Both sides run the same cases, `__fixtures__/list-spec-v1.json`.
 *
 * Structure only. Which fields exist for an entity, which operators a field accepts and whether
 * it can be sorted is the per-entity definition's business, not this module's.
 */

export const LIST_SPEC_VERSION = 1

/** `community` is the product word for what the code calls a Circle. */
export const LIST_ENTITIES = [
  'user',
  'material',
  'booking',
  'network',
  'community',
] as const

export type ListEntity = (typeof LIST_ENTITIES)[number]

/**
 * The single operator vocabulary, spelled the same in the URL, in the JSON, in the PHP enum and
 * in the assistant's tool schema. "is", "contains", "is not" are interface labels and never
 * appear on the wire.
 */
export const LIST_OPS = [
  'in',
  'not_in',
  'contains',
  'not_contains',
  'eq',
  'neq',
  'before',
  'after',
  'between',
  'last',
  'older_than',
  'is_empty',
  'is_not_empty',
] as const

export type ListOp = (typeof LIST_OPS)[number]

/** What an operator alone can say about its values; the field's type decides the rest. */
export type ListValueSyntax = 'none' | 'any' | 'date' | 'duration'

export interface ListOpRule {
  /** Fewest values the operator takes. */
  readonly min: number
  /** Most values the operator takes. */
  readonly max: number
  readonly syntax: ListValueSyntax
  /** The values are a set: the canonical form removes duplicates and sorts them. */
  readonly set: boolean
  /** A row whose field is NULL (or has no related row) matches. */
  readonly matchesNull: boolean
}

export const LIST_SPEC_BOUNDS = {
  maxFilters: 30,
  maxValues: 50,
  /** In Unicode code points, not UTF-16 units. */
  maxValueLength: 200,
  maxSearchLength: 200,
  maxSorts: 3,
  maxColumns: 50,
  maxIdentifierLength: 64,
  /** A spec built to be wrong cannot make the answer arbitrarily large. */
  maxViolations: 50,
  /** The root group of `where` and one level of groups inside it. */
  maxWhereDepth: 2,
  /** Clauses of the whole `where` tree, every group counted. */
  maxWhereClauses: 30,
  /** Nodes of one group of the tree. */
  maxWhereNodes: 30,
} as const

const rule = (
  min: number,
  max: number,
  syntax: ListValueSyntax,
  flags: { set?: boolean; matchesNull?: boolean } = {}
): ListOpRule => ({
  min,
  max,
  syntax,
  set: flags.set ?? false,
  matchesNull: flags.matchesNull ?? false,
})

/**
 * The three negative operators are the exact complement of their positive twin, so they match
 * the rows whose field is NULL: "city is not Lille" keeps the users who never gave a city.
 */
export const LIST_OP_RULES: Readonly<Record<ListOp, ListOpRule>> = {
  in: rule(1, LIST_SPEC_BOUNDS.maxValues, 'any', { set: true }),
  not_in: rule(1, LIST_SPEC_BOUNDS.maxValues, 'any', {
    set: true,
    matchesNull: true,
  }),
  contains: rule(1, 1, 'any'),
  not_contains: rule(1, 1, 'any', { matchesNull: true }),
  eq: rule(1, 1, 'any'),
  neq: rule(1, 1, 'any', { matchesNull: true }),
  before: rule(1, 1, 'date'),
  after: rule(1, 1, 'date'),
  between: rule(2, 2, 'date'),
  last: rule(1, 1, 'duration'),
  older_than: rule(1, 1, 'duration'),
  is_empty: rule(0, 0, 'none', { matchesNull: true }),
  is_not_empty: rule(0, 0, 'none'),
}

export const LIST_SORT_DIRECTIONS = ['asc', 'desc'] as const

export type ListSortDirection = (typeof LIST_SORT_DIRECTIONS)[number]

/**
 * A field identifier: `materialName`, never `material.name`. No dot, ever — the URL writes a
 * clause as `field.op.values` and splits it on its first two dots.
 */
export const LIST_IDENTIFIER_PATTERN = /^[a-zA-Z][a-zA-Z0-9]*$/

/** 1 to 999 hours, days, weeks, calendar months or calendar years. Never minutes. */
export const LIST_DURATION_PATTERN = /^[1-9][0-9]{0,2}[hdwmy]$/

/** Only the shape; that the day exists is checked by the parser. */
export const LIST_DATE_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/

/** The keys of a spec, in the order the canonical form writes them. */
export const LIST_SPEC_KEYS = [
  'v',
  'entity',
  'search',
  'includeDemo',
  'filters',
  'where',
  'sort',
  'groupBy',
  'columns',
] as const

export const LIST_FILTER_KEYS = ['field', 'op', 'values'] as const

export const LIST_SORT_KEYS = ['field', 'dir'] as const

/**
 * Group nodes, refused by name in the flat `filters`: a group belongs in `where`, and flattened
 * into the AND list it would silently show another list. `any` and `all` are the names first
 * reserved for the tree, before it was spelled `and` / `or`.
 */
export const LIST_GROUP_KEYS = ['any', 'all', 'and', 'or'] as const

/** How the nodes of a group of the `where` tree combine: all of them, or at least one. */
export const LIST_WHERE_OPS = ['and', 'or'] as const

export type ListWhereOp = (typeof LIST_WHERE_OPS)[number]

/** One clause. Values are always strings on the wire, typed by the server from the field. */
export interface ListFilter {
  readonly field: string
  readonly op: ListOp
  readonly values: readonly string[]
}

export interface ListSort {
  readonly field: string
  readonly dir: ListSortDirection
}

/**
 * A group of the AND/OR tree, as it travels: `{"and": [nodes]}` or `{"or": [nodes]}`, a node
 * being a clause or (one level down at most) another group. See `whereTree.ts` for helpers.
 */
export type ListWhere =
  | { readonly and: readonly ListWhereNode[] }
  | { readonly or: readonly ListWhereNode[] }

export type ListWhereNode = ListFilter | ListWhere

/**
 * The full form: every key present, in the contract's order.
 *
 * A spec says what the list is, never where the viewer is in it: the page, the record open in
 * the side preview, the selection and the name of the saved view it came from live in the URL
 * or in the session.
 */
export interface ListSpec {
  readonly v: typeof LIST_SPEC_VERSION
  readonly entity: ListEntity
  /** Kept verbatim: whoever builds a spec trims what a person typed. */
  readonly search: string
  readonly includeDemo: boolean
  /** A flat conjunction: every clause must hold. */
  readonly filters: readonly ListFilter[]
  /** The AND/OR tree, ANDed with `filters`; `null` without one. */
  readonly where: ListWhere | null
  /** Most significant first. The server appends `id` itself; it is never written here. */
  readonly sort: readonly ListSort[]
  readonly groupBy: string | null
  /** In display order; `null` means the entity's default columns. */
  readonly columns: readonly string[] | null
}

/** The canonical form: `v` and `entity` always, every other key only when not at its default. */
export type CanonicalListSpec = Pick<ListSpec, 'v' | 'entity'> &
  Partial<Omit<ListSpec, 'v' | 'entity'>>

/** The values the canonical form leaves out. */
export const LIST_SPEC_DEFAULTS = {
  search: '',
  includeDemo: false,
  filters: [],
  where: null,
  sort: [],
  groupBy: null,
  columns: null,
} as const satisfies Omit<ListSpec, 'v' | 'entity'>

/** The unfiltered list of an entity, in its default order. */
export function emptyListSpec(entity: ListEntity): ListSpec {
  return { v: LIST_SPEC_VERSION, entity, ...LIST_SPEC_DEFAULTS }
}

/** Structural codes, raised by the parser. Same words as the PHP `ListSpecViolation`. */
export const LIST_VIOLATION_CODES = [
  'bad_type',
  'missing',
  'unknown_key',
  'bad_version',
  'unknown_entity',
  'bad_identifier',
  'unknown_op',
  'bad_arity',
  'too_many',
  'too_long',
  'empty_value',
  'bad_value',
  'bad_range',
  'bad_dir',
  'duplicate',
  'group_not_supported',
  'too_deep',
] as const

export type ListViolationCode = (typeof LIST_VIOLATION_CODES)[number]

/**
 * One reason a spec was refused.
 *
 * `path` uses the property path syntax of API Platform's own violations
 * (`filters[2].values[0]`); the empty string is the spec itself. `allowed` is what would have
 * been accepted there, when that is a short list worth showing.
 */
export interface ListSpecViolation {
  readonly path: string
  readonly code: ListViolationCode
  readonly allowed?: readonly string[]
}

export function isListEntity(value: unknown): value is ListEntity {
  return (LIST_ENTITIES as readonly unknown[]).includes(value)
}

export function isListOp(value: unknown): value is ListOp {
  return (LIST_OPS as readonly unknown[]).includes(value)
}

export function isListSortDirection(
  value: unknown
): value is ListSortDirection {
  return (LIST_SORT_DIRECTIONS as readonly unknown[]).includes(value)
}
