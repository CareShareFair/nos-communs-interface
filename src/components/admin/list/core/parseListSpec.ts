import { canonicalise } from './canonicalise'
import {
  isListEntity,
  isListOp,
  isListSortDirection,
  LIST_DATE_PATTERN,
  LIST_DURATION_PATTERN,
  LIST_ENTITIES,
  LIST_FILTER_KEYS,
  LIST_GROUP_KEYS,
  LIST_IDENTIFIER_PATTERN,
  LIST_OP_RULES,
  LIST_OPS,
  LIST_SORT_DIRECTIONS,
  LIST_SORT_KEYS,
  LIST_SPEC_BOUNDS,
  LIST_SPEC_KEYS,
  LIST_SPEC_VERSION,
  LIST_WHERE_OPS,
  type ListFilter,
  type ListOp,
  type ListSort,
  type ListSortDirection,
  type ListSpec,
  type ListSpecViolation,
  type ListValueSyntax,
  type ListViolationCode,
  type ListWhere,
  type ListWhereNode,
} from './listSpec'
import { makeWhere } from './whereTree'

/**
 * Turns a decoded JSON value into a `ListSpec`, or says precisely why it cannot.
 *
 * The TypeScript twin of `back/src/Admin/List/Spec/ListSpecParser.php`: same checks, same
 * violation codes and paths, same two modes. Both run `__fixtures__/list-spec-v1.json`.
 *
 * Structural only: shape, vocabulary, arity, value syntax as far as the operator alone decides
 * it, and bounds. Whether a field exists for the entity or accepts the operator is checked
 * elsewhere, on the result. Pure: no clock, no network, no store.
 *
 * - `parseListSpec` (strict) returns the spec whole or throws with every violation it found.
 *   It is the mode of anything that acts: the query, the counters, the export, "select all".
 * - `parseListSpecTolerant` drops what is wrong, keeps the rest and reports what it dropped,
 *   for specs written in the past: a link in an old e-mail, a view saved before a rename.
 */

/** A refused spec, with every reason found (at most `LIST_SPEC_BOUNDS.maxViolations`). */
export class InvalidListSpecError extends Error {
  readonly violations: readonly ListSpecViolation[]

  constructor(violations: readonly ListSpecViolation[]) {
    super(
      `Invalid list spec: ${violations
        .map(({ path, code }) => (path === '' ? code : `${path}: ${code}`))
        .join(', ')}`
    )
    this.name = 'InvalidListSpecError'
    this.violations = violations
  }
}

/**
 * What tolerant parsing gives back.
 *
 * A spec that lost a clause shows MORE rows than the one that was asked for. It may be
 * displayed, with the loss stated ("1 filter ignored"); it must never feed an export, a
 * "select all" or anything else that acts — those check `isComplete` and refuse.
 */
export interface ParsedListSpec {
  readonly spec: ListSpec
  /** Why each part was dropped. */
  readonly violations: readonly ListSpecViolation[]
  /** The paths of the dropped parts (`filters[2]`, `sort[0]`, `columns`, `search`…). */
  readonly dropped: readonly string[]
  /** Nothing was dropped: the spec is the one that was asked for. */
  readonly isComplete: boolean
}

type JsonObject = Record<string, unknown>

const violation = (
  path: string,
  code: ListViolationCode,
  allowed?: readonly string[]
): ListSpecViolation => (allowed ? { path, code, allowed } : { path, code })

/**
 * A JSON object. An empty array counts as one: PHP decodes `{}` and `[]` to the same empty
 * array and cannot tell them apart, so the contract forbids building a rule on the difference.
 */
function isObject(value: unknown): value is JsonObject {
  if (typeof value !== 'object' || value === null) return false
  return !Array.isArray(value) || value.length === 0
}

/** The list a JSON value is, or `null`. An empty object counts as an empty list (see above). */
function asList(value: unknown): readonly unknown[] | null {
  if (Array.isArray(value)) return value
  return isObject(value) && Object.keys(value).length === 0 ? [] : null
}

/**
 * A key set to `undefined` is absent: JSON cannot carry it, and a spec assembled in code with
 * an optional part left undefined must read like the one that reaches the server.
 */
function has(object: JsonObject, key: string): boolean {
  return (
    Object.prototype.hasOwnProperty.call(object, key) &&
    object[key] !== undefined
  )
}

function keysOf(object: JsonObject): string[] {
  return Object.keys(object).filter((key) => object[key] !== undefined)
}

/** Whether a string has more Unicode code points than `max` — not UTF-16 units. */
function isLongerThan(value: string, max: number): boolean {
  // A code point takes one or two units: no need to count when the units already fit.
  if (value.length <= max) return false

  let count = 0
  for (const _codePoint of value) {
    if (++count > max) return true
  }
  return false
}

/** A real calendar date written `YYYY-MM-DD`, years 0001 to 9999. */
function isDate(value: string): boolean {
  if (!LIST_DATE_PATTERN.test(value)) return false

  const year = Number(value.slice(0, 4))
  const month = Number(value.slice(5, 7))
  const day = Number(value.slice(8, 10))
  if (year < 1 || month < 1 || month > 12 || day < 1) return false

  const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  const daysInMonth = [
    31,
    isLeapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ]
  return day <= daysInMonth[month - 1]
}

function checkVersion(input: JsonObject): ListSpecViolation[] {
  if (!has(input, 'v')) return [violation('v', 'missing')]
  if (typeof input.v !== 'number') {
    return [violation('v', 'bad_type', ['integer'])]
  }
  // JSON has one number type: `1.0` is the number 1.
  if (input.v !== LIST_SPEC_VERSION) {
    return [violation('v', 'bad_version', [String(LIST_SPEC_VERSION)])]
  }
  return []
}

function checkEntity(input: JsonObject): ListSpecViolation[] {
  if (!has(input, 'entity')) {
    return [violation('entity', 'missing', LIST_ENTITIES)]
  }
  if (typeof input.entity !== 'string') {
    return [violation('entity', 'bad_type', ['string'])]
  }
  if (!isListEntity(input.entity)) {
    return [violation('entity', 'unknown_entity', LIST_ENTITIES)]
  }
  return []
}

function checkSearch(search: unknown): ListSpecViolation | null {
  if (typeof search !== 'string') {
    return violation('search', 'bad_type', ['string'])
  }
  if (isLongerThan(search, LIST_SPEC_BOUNDS.maxSearchLength)) {
    return violation('search', 'too_long', [
      String(LIST_SPEC_BOUNDS.maxSearchLength),
    ])
  }
  return null
}

/** @param types what the violation advertises as accepted there */
function checkIdentifier(
  identifier: unknown,
  path: string,
  types: readonly string[] = ['string']
): ListSpecViolation | null {
  if (typeof identifier !== 'string') return violation(path, 'bad_type', types)
  if (!LIST_IDENTIFIER_PATTERN.test(identifier)) {
    return violation(path, 'bad_identifier')
  }
  if (identifier.length > LIST_SPEC_BOUNDS.maxIdentifierLength) {
    return violation(path, 'too_long', [
      String(LIST_SPEC_BOUNDS.maxIdentifierLength),
    ])
  }
  return null
}

function unknownKeys(
  raw: JsonObject,
  known: readonly string[],
  path: string
): ListSpecViolation[] {
  return keysOf(raw)
    .filter((key) => !known.includes(key))
    .map((key) => violation(`${path}.${key}`, 'unknown_key', known))
}

/** @param values well-formed strings, in the number the operator takes */
function checkSyntax(
  values: readonly string[],
  path: string,
  syntax: ListValueSyntax
): ListSpecViolation[] {
  const violations: ListSpecViolation[] = []

  if (syntax === 'duration') {
    values.forEach((value, index) => {
      if (!LIST_DURATION_PATTERN.test(value)) {
        violations.push(
          violation(`${path}[${index}]`, 'bad_value', ['<1-999><h|d|w|m|y>'])
        )
      }
    })
  }

  if (syntax === 'date') {
    values.forEach((value, index) => {
      if (!isDate(value)) {
        violations.push(
          violation(`${path}[${index}]`, 'bad_value', ['YYYY-MM-DD'])
        )
      }
    })

    // ISO dates compare as strings. An inverted range matches nothing: say so instead of
    // showing an empty list, or of swapping the bounds behind the sender's back.
    if (
      violations.length === 0 &&
      values.length === 2 &&
      values[0] > values[1]
    ) {
      violations.push(violation(path, 'bad_range'))
    }
  }

  return violations
}

function readValues(
  raw: unknown,
  path: string,
  op: ListOp | null
): { values: string[]; violations: ListSpecViolation[] } {
  const list = asList(raw)
  if (list === null) {
    return { values: [], violations: [violation(path, 'bad_type', ['array'])] }
  }
  if (list.length > LIST_SPEC_BOUNDS.maxValues) {
    return {
      values: [],
      violations: [
        violation(path, 'too_many', [String(LIST_SPEC_BOUNDS.maxValues)]),
      ],
    }
  }

  const values: string[] = []
  const violations: ListSpecViolation[] = []
  list.forEach((value, index) => {
    const valuePath = `${path}[${index}]`
    if (typeof value !== 'string') {
      // Always strings on the wire: `false` is "false", 30 is "30".
      violations.push(violation(valuePath, 'bad_type', ['string']))
    } else if (value === '') {
      violations.push(violation(valuePath, 'empty_value'))
    } else if (isLongerThan(value, LIST_SPEC_BOUNDS.maxValueLength)) {
      violations.push(
        violation(valuePath, 'too_long', [
          String(LIST_SPEC_BOUNDS.maxValueLength),
        ])
      )
    } else {
      values.push(value)
    }
  })

  if (op === null) return { values, violations }

  const { min, max, syntax } = LIST_OP_RULES[op]
  if (list.length < min || list.length > max) {
    violations.push(
      violation(path, 'bad_arity', [
        min === max ? String(min) : `${min}..${max}`,
      ])
    )
  }
  if (violations.length > 0) return { values, violations }

  return { values, violations: checkSyntax(values, path, syntax) }
}

/** The clause, or the violations that make it unreadable (never an empty list). */
function readFilter(
  raw: unknown,
  path: string
): ListFilter | ListSpecViolation[] {
  if (!isObject(raw)) return [violation(path, 'bad_type', ['object'])]

  if (LIST_GROUP_KEYS.some((key) => has(raw, key))) {
    // `filters` is a flat conjunction: a group belongs in `where`. Silently flattened it would
    // change the meaning of the list, so it is refused by name instead of as an unknown key.
    return [violation(path, 'group_not_supported')]
  }

  const violations = unknownKeys(raw, LIST_FILTER_KEYS, path)

  let field: string | null = null
  if (!has(raw, 'field')) {
    violations.push(violation(`${path}.field`, 'missing'))
  } else {
    const invalid = checkIdentifier(raw.field, `${path}.field`)
    if (invalid) violations.push(invalid)
    else field = raw.field as string
  }

  let op: ListOp | null = null
  if (!has(raw, 'op')) {
    violations.push(violation(`${path}.op`, 'missing', LIST_OPS))
  } else if (typeof raw.op !== 'string') {
    violations.push(violation(`${path}.op`, 'bad_type', ['string']))
  } else if (!isListOp(raw.op)) {
    violations.push(violation(`${path}.op`, 'unknown_op', LIST_OPS))
  } else {
    op = raw.op
  }

  // `values` may be left out by an operator that takes none; for the others the arity check
  // says what is missing.
  const read = readValues(
    has(raw, 'values') ? raw.values : [],
    `${path}.values`,
    op
  )
  violations.push(...read.violations)

  if (violations.length > 0 || field === null || op === null) return violations

  return { field, op, values: read.values }
}

/** A node of the tree that is a group rather than a clause: it names `and` or `or`. */
const isGroupNode = (raw: unknown): boolean =>
  isObject(raw) && LIST_WHERE_OPS.some((op) => has(raw, op))

/**
 * One group of the `where` tree: an object with a single key, `and` or `or`, holding 1 to
 * `maxWhereNodes` nodes, each a clause or (above the deepest level) a group.
 *
 * @param counter counts every clause met, valid or not: bounds count what was sent
 */
function readGroup(
  raw: unknown,
  path: string,
  depth: number,
  counter: { clauses: number }
): ListWhere | ListSpecViolation[] {
  if (!isObject(raw)) return [violation(path, 'bad_type', ['object'])]

  const violations = unknownKeys(raw, LIST_WHERE_OPS, path)
  const present = LIST_WHERE_OPS.filter((op) => has(raw, op))
  if (present.length === 0) {
    violations.push(violation(path, 'missing', LIST_WHERE_OPS))
  } else if (present.length > 1) {
    violations.push(violation(path, 'duplicate', LIST_WHERE_OPS))
  }
  if (violations.length > 0) return violations

  const op = present[0]
  const nodesPath = `${path}.${op}`
  const rawNodes = asList(raw[op])
  if (rawNodes === null) return [violation(nodesPath, 'bad_type', ['array'])]
  if (rawNodes.length === 0) {
    return [
      violation(nodesPath, 'bad_arity', [
        `1..${LIST_SPEC_BOUNDS.maxWhereNodes}`,
      ]),
    ]
  }
  if (rawNodes.length > LIST_SPEC_BOUNDS.maxWhereNodes) {
    return [
      violation(nodesPath, 'too_many', [
        String(LIST_SPEC_BOUNDS.maxWhereNodes),
      ]),
    ]
  }

  const nodes: ListWhereNode[] = []
  rawNodes.forEach((rawNode, index) => {
    const nodePath = `${nodesPath}[${index}]`
    if (isGroupNode(rawNode)) {
      if (depth >= LIST_SPEC_BOUNDS.maxWhereDepth) {
        violations.push(
          violation(nodePath, 'too_deep', [
            String(LIST_SPEC_BOUNDS.maxWhereDepth),
          ])
        )
        return
      }
      const group = readGroup(rawNode, nodePath, depth + 1, counter)
      if (Array.isArray(group)) violations.push(...group)
      else nodes.push(group)
      return
    }
    counter.clauses++
    const clause = readFilter(rawNode, nodePath)
    if (Array.isArray(clause)) violations.push(...clause)
    else nodes.push(clause)
  })

  if (violations.length > 0) return violations
  return makeWhere(op, nodes)
}

/** @param sortedFields the fields of the valid sort keys before this one */
function readSort(
  raw: unknown,
  path: string,
  sortedFields: readonly string[]
): ListSort | ListSpecViolation[] {
  if (!isObject(raw)) return [violation(path, 'bad_type', ['object'])]

  const violations = unknownKeys(raw, LIST_SORT_KEYS, path)

  let field: string | null = null
  if (!has(raw, 'field')) {
    violations.push(violation(`${path}.field`, 'missing'))
  } else {
    const invalid = checkIdentifier(raw.field, `${path}.field`)
    if (invalid) {
      violations.push(invalid)
    } else if (sortedFields.includes(raw.field as string)) {
      // Sorting twice by the same field: the second key can never decide anything.
      violations.push(violation(`${path}.field`, 'duplicate'))
    } else {
      field = raw.field as string
    }
  }

  let dir: ListSortDirection = 'asc'
  if (has(raw, 'dir')) {
    if (typeof raw.dir !== 'string') {
      violations.push(violation(`${path}.dir`, 'bad_type', ['string']))
    } else if (!isListSortDirection(raw.dir)) {
      violations.push(violation(`${path}.dir`, 'bad_dir', LIST_SORT_DIRECTIONS))
    } else {
      dir = raw.dir
    }
  }

  if (violations.length > 0 || field === null) return violations

  return { field, dir }
}

function readColumns(raw: unknown): {
  columns: string[]
  violations: ListSpecViolation[]
} {
  const list = asList(raw)
  if (list === null) {
    return {
      columns: [],
      violations: [violation('columns', 'bad_type', ['array', 'null'])],
    }
  }
  if (list.length === 0) {
    // "The default columns" is null. An empty list would be a table with nothing in it.
    return {
      columns: [],
      violations: [
        violation('columns', 'bad_arity', [
          `1..${LIST_SPEC_BOUNDS.maxColumns}`,
        ]),
      ],
    }
  }
  if (list.length > LIST_SPEC_BOUNDS.maxColumns) {
    return {
      columns: [],
      violations: [
        violation('columns', 'too_many', [String(LIST_SPEC_BOUNDS.maxColumns)]),
      ],
    }
  }

  const columns: string[] = []
  const violations: ListSpecViolation[] = []
  list.forEach((column, index) => {
    const path = `columns[${index}]`
    const invalid = checkIdentifier(column, path)
    if (invalid) violations.push(invalid)
    else if (columns.includes(column as string)) {
      violations.push(violation(path, 'duplicate'))
    } else {
      columns.push(column as string)
    }
  })

  return { columns, violations }
}

/**
 * Tolerant mode: what is wrong is dropped and reported, the rest is kept.
 *
 * The part dropped is the smallest one that still means something alone: one clause, one sort
 * key, the search text, the grouping, the whole column list.
 *
 * @throws InvalidListSpecError when there is nothing to fall back on: the input is not an
 *   object, or its version or its entity cannot be read
 */
export function parseListSpecTolerant(input: unknown): ParsedListSpec {
  if (!isObject(input)) {
    throw new InvalidListSpecError([violation('', 'bad_type', ['object'])])
  }

  // Fatal violations first, so that the cap below can never cut them off.
  const fatal = [...checkVersion(input), ...checkEntity(input)]
  const violations: ListSpecViolation[] = []
  const dropped: string[] = []

  for (const key of keysOf(input)) {
    if (!(LIST_SPEC_KEYS as readonly string[]).includes(key)) {
      violations.push(violation(key, 'unknown_key', LIST_SPEC_KEYS))
      dropped.push(key)
    }
  }

  let search = ''
  if (has(input, 'search')) {
    const invalid = checkSearch(input.search)
    if (invalid) {
      violations.push(invalid)
      dropped.push('search')
    } else {
      search = input.search as string
    }
  }

  let includeDemo = false
  if (has(input, 'includeDemo')) {
    if (typeof input.includeDemo === 'boolean') {
      includeDemo = input.includeDemo
    } else {
      violations.push(violation('includeDemo', 'bad_type', ['boolean']))
      dropped.push('includeDemo')
    }
  }

  const filters: ListFilter[] = []
  if (has(input, 'filters')) {
    const rawFilters = asList(input.filters)
    if (rawFilters === null) {
      violations.push(violation('filters', 'bad_type', ['array']))
      dropped.push('filters')
    } else if (rawFilters.length > LIST_SPEC_BOUNDS.maxFilters) {
      // Counted as received, before duplicates are merged, and not looked into.
      violations.push(
        violation('filters', 'too_many', [String(LIST_SPEC_BOUNDS.maxFilters)])
      )
      dropped.push('filters')
    } else {
      rawFilters.forEach((rawFilter, index) => {
        const path = `filters[${index}]`
        const filter = readFilter(rawFilter, path)
        if (Array.isArray(filter)) {
          violations.push(...filter)
          dropped.push(path)
        } else {
          filters.push(filter)
        }
      })
    }
  }

  let where: ListWhere | null = null
  if (has(input, 'where') && input.where !== null) {
    const counter = { clauses: 0 }
    const read = readGroup(input.where, 'where', 1, counter)
    if (Array.isArray(read)) {
      // The tree is dropped whole: one clause less in an OR shows FEWER rows, one less in an
      // AND more, and neither is the list that was asked for.
      violations.push(...read)
      dropped.push('where')
    } else if (counter.clauses > LIST_SPEC_BOUNDS.maxWhereClauses) {
      violations.push(
        violation('where', 'too_many', [
          String(LIST_SPEC_BOUNDS.maxWhereClauses),
        ])
      )
      dropped.push('where')
    } else {
      where = read
    }
  }

  const sort: ListSort[] = []
  if (has(input, 'sort')) {
    const rawSort = asList(input.sort)
    if (rawSort === null) {
      violations.push(violation('sort', 'bad_type', ['array']))
      dropped.push('sort')
    } else if (rawSort.length > LIST_SPEC_BOUNDS.maxSorts) {
      violations.push(
        violation('sort', 'too_many', [String(LIST_SPEC_BOUNDS.maxSorts)])
      )
      dropped.push('sort')
    } else {
      rawSort.forEach((rawKey, index) => {
        const path = `sort[${index}]`
        const key = readSort(
          rawKey,
          path,
          sort.map(({ field }) => field)
        )
        if (Array.isArray(key)) {
          violations.push(...key)
          dropped.push(path)
        } else {
          sort.push(key)
        }
      })
    }
  }

  let groupBy: string | null = null
  if (has(input, 'groupBy') && input.groupBy !== null) {
    const invalid = checkIdentifier(input.groupBy, 'groupBy', [
      'string',
      'null',
    ])
    if (invalid) {
      violations.push(invalid)
      dropped.push('groupBy')
    } else {
      groupBy = input.groupBy as string
    }
  }

  let columns: string[] | null = null
  if (has(input, 'columns') && input.columns !== null) {
    const read = readColumns(input.columns)
    if (read.violations.length === 0) {
      columns = read.columns
    } else {
      violations.push(...read.violations)
      dropped.push('columns')
    }
  }

  const { entity } = input
  if (fatal.length > 0 || !isListEntity(entity)) {
    throw new InvalidListSpecError(
      [...fatal, ...violations].slice(0, LIST_SPEC_BOUNDS.maxViolations)
    )
  }

  return {
    spec: canonicalise({
      v: LIST_SPEC_VERSION,
      entity,
      search,
      includeDemo,
      filters,
      where,
      sort,
      groupBy,
      columns,
    }),
    violations: violations.slice(0, LIST_SPEC_BOUNDS.maxViolations),
    dropped,
    isComplete: dropped.length === 0,
  }
}

/**
 * Strict mode: the spec is returned whole — in canonical order, full form — or not at all.
 * Nothing is ignored in silence.
 *
 * @throws InvalidListSpecError with every violation found (at most
 *   `LIST_SPEC_BOUNDS.maxViolations`)
 */
export function parseListSpec(input: unknown): ListSpec {
  const parsed = parseListSpecTolerant(input)
  if (parsed.violations.length > 0) {
    throw new InvalidListSpecError(parsed.violations)
  }
  return parsed.spec
}
