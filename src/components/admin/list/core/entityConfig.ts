import { canonicalise, isSameSpec } from './canonicalise'
import {
  LIST_OP_RULES,
  type ListEntity,
  type ListFilter,
  type ListOp,
  type ListSort,
  type ListSpec,
} from './listSpec'
import type { ListUrlDropReason } from './urlCodec'
import { whereClauses } from './whereTree'

/**
 * What the front knows of an entity's list: its fields, how each one is filtered and sorted,
 * its presets. The back owns which fields and operators exist (its `ListDefinition`, whose
 * snapshot the front keeps and tests its configs against); the front owns how they are
 * rendered. A field lists in `ops` only operators the server accepts on it: the list never
 * offers a filter the server would refuse.
 */

/**
 * `choice`: a closed set of values (a boolean shown as two choices included). `status` is a
 * choice that reads as the row's state and may drive the tiles.
 */
export type ListFieldType = 'choice' | 'status' | 'text' | 'number' | 'date'

/** The operators each type may offer at most; a field narrows them to what the server accepts. */
export const LIST_FIELD_TYPE_OPS: Readonly<
  Record<ListFieldType, readonly ListOp[]>
> = {
  choice: ['in', 'not_in', 'is_empty', 'is_not_empty'],
  status: ['in', 'not_in'],
  text: [
    'contains',
    'not_contains',
    'eq',
    'neq',
    'in',
    'not_in',
    'is_empty',
    'is_not_empty',
  ],
  number: ['eq', 'neq', 'in', 'not_in', 'is_empty', 'is_not_empty'],
  date: [
    'between',
    'last',
    'before',
    'after',
    'older_than',
    'is_empty',
    'is_not_empty',
  ],
}

export interface ListChoice {
  /** As on the wire: `"true"`, `"false"`, an enum case. */
  readonly value: string
  /** i18n key of its label. */
  readonly labelKey: string
  readonly palette?: string
}

/**
 * Values that are records of another entity (the communities of a user): too many to list in
 * the config, they are searched and named by the page's value transport (`useListValues.ts`).
 */
export interface ListValueSource {
  /** What the transport looks up: `community`, `network`. */
  readonly source: string
  /** i18n key of the `is_empty` choice and chip: « Sans communauté ». */
  readonly emptyLabelKey: string
  /** i18n key of the `is_not_empty` choice and chip: « Avec une communauté ». */
  readonly notEmptyLabelKey: string
}

export interface ListFieldConfig<Row> {
  /** `/^[a-zA-Z][a-zA-Z0-9]*$/`: the same identifier as in the spec and the URL. */
  readonly id: string
  readonly type: ListFieldType
  /** i18n key of its label, as it reads in a chip: "Compte", "Créé le". */
  readonly labelKey: string
  /** The raw value of a row, for whatever does not render a cell (CSV, groups, assistant). */
  readonly value?: (row: Row) => string | number | boolean | null | undefined
  readonly choices?: readonly ListChoice[]
  /** The operators offered — those the server accepts on it. Empty: not filterable. */
  readonly ops: readonly ListOp[]
  readonly sortable?: boolean
  /** The server counts its values (`adminListFacets`): a filter shows each value's count. */
  readonly facetable?: boolean
  readonly groupable?: boolean
  /**
   * A row holds several values of it (the server's `multiValued`): grouping repeats the row in
   * each of its groups, served as (row, group) pairs (`adminListGroupedRows`).
   */
  readonly multiValued?: boolean
  /** Values looked up rather than listed in `choices`. */
  readonly values?: ListValueSource
  /** The table column that shows it, which carries its sort arrow and its funnel. */
  readonly column?: string
}

/** A named set of clauses: a tile, a quick filter. */
export interface ListPreset {
  readonly id: string
  readonly labelKey: string
  readonly filters: readonly ListFilter[]
  readonly palette?: string
}

/**
 * Tiles share the fields they set: clicking one replaces every clause on those fields with
 * its own, and its count is the current list's with the same replacement.
 */
export interface ListTileGroup {
  readonly fields: readonly string[]
  readonly tiles: readonly ListPreset[]
}

export interface ListDefaultView {
  readonly id: string
  readonly labelKey: string
  readonly spec: Partial<Pick<ListSpec, 'search' | 'filters' | 'sort'>>
}

export interface ListRowAction<Row> {
  readonly id: string
  readonly labelKey: string
  readonly danger?: boolean
  readonly when?: (row: Row) => boolean
}

export interface ListEntityConfig<Row> {
  readonly entity: ListEntity
  readonly fields: readonly ListFieldConfig<Row>[]
  readonly search: boolean
  /** i18n key of the search box's placeholder, naming what it searches (« Nom, slug… »). */
  readonly searchPlaceholderKey?: string
  /** The demo switch; `labelKey` names what it shows ("fictifs" for users). */
  readonly demo: { readonly supported: boolean; readonly labelKey?: string }
  readonly tiles: ListTileGroup | null
  readonly quickFilters: readonly ListPreset[]
  /**
   * The first one is what `/admin/<entity>` bare shows: usually the empty spec; when it is not
   * (networks hide the disabled ones), the bare URL opens it with `view=` pointing at it.
   */
  readonly defaultViews: readonly ListDefaultView[]
  readonly rowActions: readonly ListRowAction<Row>[]
  readonly pageSizes: readonly number[]
}

export function fieldOf<Row>(
  config: ListEntityConfig<Row>,
  id: string
): ListFieldConfig<Row> | undefined {
  return config.fields.find((field) => field.id === id)
}

export function filterableFields<Row>(
  config: ListEntityConfig<Row>
): ListFieldConfig<Row>[] {
  return config.fields.filter((field) => field.ops.length > 0)
}

/** Why one clause cannot be applied by this entity, or `null`. */
export function clauseProblem<Row>(
  config: ListEntityConfig<Row>,
  filter: ListFilter
): ListUrlDropReason | null {
  const field = fieldOf(config, filter.field)
  if (!field) return 'unknown_field'
  if (!field.ops.includes(filter.op)) return 'op_not_allowed'
  if (field.choices && LIST_OP_RULES[filter.op].syntax === 'any') {
    const known = field.choices.map(({ value }) => value)
    if (filter.values.some((value) => !known.includes(value)))
      return 'bad_value'
  }
  return null
}

export interface EntityDropped {
  readonly kind:
    'filter' | 'where' | 'sort' | 'groupBy' | 'columns' | 'search' | 'demo'
  readonly filter?: ListFilter
  readonly sort?: ListSort
  readonly reason: ListUrlDropReason
}

/**
 * Narrows a well-formed spec to what this entity can apply: unknown fields, operators the
 * field does not accept, choices that do not exist, sorts it cannot run. Each part dropped
 * is reported — the caller states the loss, never hides it.
 */
export function applyEntityConfig<Row>(
  config: ListEntityConfig<Row>,
  spec: ListSpec
): { spec: ListSpec; dropped: EntityDropped[] } {
  const dropped: EntityDropped[] = []
  const filters: ListFilter[] = []

  for (const filter of canonicalise(spec).filters) {
    const reason = clauseProblem(config, filter)
    if (reason) dropped.push({ kind: 'filter', filter, reason })
    else filters.push(filter)
  }

  // One clause the entity cannot apply drops the whole tree, as the parser does.
  let where = spec.where
  if (where !== null) {
    const reason = whereClauses(where)
      .map((clause) => clauseProblem(config, clause))
      .find((problem) => problem !== null)
    if (reason) {
      dropped.push({ kind: 'where', reason })
      where = null
    }
  }

  const sort: ListSort[] = []
  for (const key of spec.sort) {
    const field = fieldOf(config, key.field)
    if (!field)
      dropped.push({ kind: 'sort', sort: key, reason: 'unknown_field' })
    else if (!field.sortable)
      dropped.push({ kind: 'sort', sort: key, reason: 'not_sortable' })
    else sort.push(key)
  }

  let groupBy = spec.groupBy
  if (groupBy !== null && !fieldOf(config, groupBy)?.groupable) {
    dropped.push({ kind: 'groupBy', reason: 'not_groupable' })
    groupBy = null
  }

  let columns = spec.columns
  if (columns && columns.some((column) => !fieldOf(config, column))) {
    dropped.push({ kind: 'columns', reason: 'unknown_field' })
    columns = null
  }

  let search = spec.search
  if (search !== '' && !config.search) {
    dropped.push({ kind: 'search', reason: 'op_not_allowed' })
    search = ''
  }

  let includeDemo = spec.includeDemo
  if (includeDemo && !config.demo.supported) {
    dropped.push({ kind: 'demo', reason: 'op_not_allowed' })
    includeDemo = false
  }

  return {
    spec: {
      ...spec,
      search,
      includeDemo,
      filters,
      where,
      sort,
      groupBy,
      columns,
    },
    dropped,
  }
}

/** The spec without any clause on `fields`. */
export function withoutFields(
  spec: ListSpec,
  fields: readonly string[]
): ListSpec {
  return {
    ...spec,
    filters: spec.filters.filter((filter) => !fields.includes(filter.field)),
  }
}

/** The spec once `tile` is applied: its clauses replace every clause on the group's fields. */
export function applyTile(
  spec: ListSpec,
  group: ListTileGroup,
  tile: ListPreset
): ListSpec {
  return canonicalise({
    ...withoutFields(spec, group.fields),
    filters: [...withoutFields(spec, group.fields).filters, ...tile.filters],
  })
}

/** Whether the clauses of `spec` on the group's fields are exactly the tile's. */
export function isTileActive(
  spec: ListSpec,
  group: ListTileGroup,
  tile: ListPreset
): boolean {
  return isSameSpec(applyTile(spec, group, tile), spec)
}

/** Adds a clause, or replaces the one at `index` (an edited chip). */
export function withClause(
  spec: ListSpec,
  filter: ListFilter,
  index?: number
): ListSpec {
  const filters = [...spec.filters]
  if (index === undefined || index < 0 || index >= filters.length)
    filters.push(filter)
  else filters[index] = filter
  return canonicalise({ ...spec, filters })
}

export function withoutClause(spec: ListSpec, index: number): ListSpec {
  return canonicalise({
    ...spec,
    filters: spec.filters.filter((_, position) => position !== index),
  })
}
