import { describe, expect, it } from 'vitest'

import rawFixtures from '../__fixtures__/list-spec-v1.json'
import {
  canonicalise,
  compareCodePoints,
  isSameSpec,
  toCanonicalForm,
  toCanonicalJson,
} from '../canonicalise'
import {
  emptyListSpec,
  LIST_ENTITIES,
  LIST_IDENTIFIER_PATTERN,
  LIST_OP_RULES,
  LIST_OPS,
  LIST_SORT_DIRECTIONS,
  LIST_SPEC_BOUNDS,
  LIST_SPEC_DEFAULTS,
  LIST_SPEC_KEYS,
  LIST_SPEC_VERSION,
  LIST_VIOLATION_CODES,
  type ListSpec,
  type ListSpecViolation,
} from '../listSpec'
import {
  InvalidListSpecError,
  parseListSpec,
  parseListSpecTolerant,
} from '../parseListSpec'

/*
 * The ListSpec v1 contract, run case by case from the fixtures the back runs too
 * (`back/tests/Unit/Admin/List/ListSpecParserTest.php`). The file is the contract in executable
 * form: a case that fails here and passes there means the two parsers disagree.
 */

interface Fixtures {
  contract: {
    version: number
    entities: string[]
    keys: string[]
    defaults: Record<string, unknown>
    identifierPattern: string
    directions: string[]
    operators: Record<string, unknown>
    bounds: Record<string, number>
    violationCodes: string[]
  }
  valid: Array<{
    name: string
    input: unknown
    canonical: { entity: string; filters?: Array<{ op: string }> }
  }>
  invalid: Array<{
    name: string
    input: unknown
    violations: Array<{ path: string; code: string }>
    tolerant: { canonical: unknown; dropped: string[] } | null
  }>
}

const fixtures = rawFixtures as unknown as Fixtures

/** Violations as comparable strings: their order is not part of the contract. */
const keysOf = (violations: ReadonlyArray<{ path: string; code: string }>) =>
  violations.map(({ path, code }) => `${path} → ${code}`).sort()

/** The violations a strict parse refuses the input with. */
const refusal = (input: unknown): readonly ListSpecViolation[] => {
  try {
    parseListSpec(input)
  } catch (error) {
    if (error instanceof InvalidListSpecError) return error.violations
    throw error
  }
  throw new Error('The spec was accepted')
}

describe('the shared fixtures', () => {
  it('hold enough cases for the contract to mean something', () => {
    expect(fixtures.valid.length).toBeGreaterThanOrEqual(12)
    expect(fixtures.invalid.length).toBeGreaterThanOrEqual(12)

    // Every operator and every entity is exercised by at least one valid case.
    const entities = new Set(fixtures.valid.map((c) => c.canonical.entity))
    const ops = new Set(
      fixtures.valid.flatMap((c) =>
        (c.canonical.filters ?? []).map((filter) => filter.op)
      )
    )
    expect(LIST_OPS.filter((op) => !ops.has(op))).toEqual([])
    expect(LIST_ENTITIES.filter((entity) => !entities.has(entity))).toEqual([])

    // Every structural violation code is exercised by at least one invalid case.
    const codes = new Set(
      fixtures.invalid.flatMap((c) => c.violations.map(({ code }) => code))
    )
    expect(LIST_VIOLATION_CODES.filter((code) => !codes.has(code))).toEqual([])
  })

  it('agree with the vocabulary and the bounds written in this module', () => {
    const { contract } = fixtures

    expect(contract.version).toBe(LIST_SPEC_VERSION)
    expect(contract.entities).toEqual([...LIST_ENTITIES])
    expect(contract.directions).toEqual([...LIST_SORT_DIRECTIONS])
    expect(contract.violationCodes).toEqual([...LIST_VIOLATION_CODES])
    expect(contract.identifierPattern).toBe(LIST_IDENTIFIER_PATTERN.source)
    expect(contract.bounds).toEqual(LIST_SPEC_BOUNDS)
    expect(contract.keys).toEqual([...LIST_SPEC_KEYS])
    expect(contract.defaults).toEqual(LIST_SPEC_DEFAULTS)

    // Same operators, in the same order, with the same rules.
    expect(Object.keys(contract.operators)).toEqual([...LIST_OPS])
    expect(contract.operators).toEqual(LIST_OP_RULES)

    // The canonical form of a spec with nothing set is exactly "every default left out".
    const empty = emptyListSpec('user')
    expect(Object.keys(empty)).toEqual(contract.keys)
    expect(toCanonicalJson(empty)).toBe('{"v":1,"entity":"user"}')
  })
})

describe('a valid spec', () => {
  it.each(fixtures.valid.map((c) => [c.name, c] as const))(
    '%s',
    (_name, { input, canonical }) => {
      const spec = parseListSpec(input)

      // Compared as strings: the order of the keys is part of the canonical form.
      expect(toCanonicalJson(spec)).toBe(JSON.stringify(canonical))

      // The canonical and the full forms both parse back to the same spec.
      expect(toCanonicalJson(parseListSpec(toCanonicalForm(spec)))).toBe(
        toCanonicalJson(spec)
      )
      expect(isSameSpec(parseListSpec(spec), spec)).toBe(true)
      expect(isSameSpec(parseListSpec(canonical), spec)).toBe(true)
      // The full form has every key, in the contract's order, and is already canonical.
      expect(Object.keys(spec)).toEqual([...LIST_SPEC_KEYS])
      expect(canonicalise(spec)).toEqual(spec)

      const tolerant = parseListSpecTolerant(input)
      expect(tolerant.isComplete).toBe(true)
      expect(tolerant.violations).toEqual([])
      expect(tolerant.dropped).toEqual([])
      expect(isSameSpec(tolerant.spec, spec)).toBe(true)
    }
  )
})

describe('an invalid spec', () => {
  it.each(fixtures.invalid.map((c) => [c.name, c] as const))(
    '%s',
    (_name, { input, violations, tolerant }) => {
      expect(keysOf(refusal(input))).toEqual(keysOf(violations))

      if (tolerant === null) {
        // Nothing to fall back on: tolerant mode refuses it the same way.
        expect(() => parseListSpecTolerant(input)).toThrow(InvalidListSpecError)
        return
      }

      const parsed = parseListSpecTolerant(input)
      expect(toCanonicalJson(parsed.spec)).toBe(
        JSON.stringify(tolerant.canonical)
      )
      expect([...parsed.dropped].sort()).toEqual([...tolerant.dropped].sort())
      expect(parsed.isComplete).toBe(false)
      expect(keysOf(parsed.violations)).toEqual(keysOf(violations))
    }
  )
})

describe('parseListSpec', () => {
  it('says what would have been accepted', () => {
    expect(
      refusal({
        v: 1,
        entity: 'user',
        filters: [
          { field: 'enabled', op: 'is', values: ['false'] },
          { field: 'status', op: 'in', values: [] },
          { field: 'createdAt', op: 'between', values: ['2026-01-01'] },
        ],
      })
    ).toEqual([
      { path: 'filters[0].op', code: 'unknown_op', allowed: [...LIST_OPS] },
      { path: 'filters[1].values', code: 'bad_arity', allowed: ['1..50'] },
      { path: 'filters[2].values', code: 'bad_arity', allowed: ['2'] },
    ])
  })

  it('caps the number of violations it reports, without losing track of what it dropped', () => {
    // 30 clauses of 50 non-string values: 1 500 violations if nothing stopped the count.
    const input = {
      v: 1,
      entity: 'user',
      filters: Array.from({ length: LIST_SPEC_BOUNDS.maxFilters }, () => ({
        field: 'status',
        op: 'in',
        values: Array.from({ length: LIST_SPEC_BOUNDS.maxValues }, () => 1),
      })),
    }

    const parsed = parseListSpecTolerant(input)
    expect(parsed.violations).toHaveLength(LIST_SPEC_BOUNDS.maxViolations)
    expect(parsed.dropped).toHaveLength(LIST_SPEC_BOUNDS.maxFilters)
    expect(parsed.spec.filters).toEqual([])

    expect(refusal(input)).toHaveLength(LIST_SPEC_BOUNDS.maxViolations)
  })

  it('never lets the cap hide why nothing could be kept', () => {
    const violations = refusal({
      v: 2,
      entity: 'user',
      filters: Array.from({ length: LIST_SPEC_BOUNDS.maxFilters }, () => ({
        field: 'a.b',
        op: 'is',
        values: [1, 2],
      })),
    })

    expect(violations).toHaveLength(LIST_SPEC_BOUNDS.maxViolations)
    expect(violations[0]).toEqual({
      path: 'v',
      code: 'bad_version',
      allowed: ['1'],
    })
  })

  it('reads an empty object and an empty list alike, as PHP does', () => {
    // PHP decodes `{}` and `[]` to the same empty array: no rule rests on the difference.
    expect(keysOf(refusal([]))).toEqual(['entity → missing', 'v → missing'])
    expect(
      toCanonicalJson(
        parseListSpec({ v: 1, entity: 'user', filters: {}, sort: {} })
      )
    ).toBe('{"v":1,"entity":"user"}')
    expect(
      keysOf(refusal({ v: 1, entity: 'user', filters: [[]], columns: {} }))
    ).toEqual([
      'columns → bad_arity',
      'filters[0].field → missing',
      'filters[0].op → missing',
    ])
  })

  it('reads a key left undefined as a key left out', () => {
    const spec = parseListSpec({
      v: 1,
      entity: 'user',
      search: undefined,
      groupBy: undefined,
      filters: [{ field: 'phone', op: 'is_empty', values: undefined }],
    })

    expect(toCanonicalJson(spec)).toBe(
      '{"v":1,"entity":"user","filters":[{"field":"phone","op":"is_empty","values":[]}]}'
    )
  })

  it('does not hand back the arrays it was given', () => {
    const values = ['b', 'a']
    const input = {
      v: 1,
      entity: 'user',
      filters: [{ field: 'status', op: 'in', values }],
    }

    expect(parseListSpec(input).filters[0].values).toEqual(['a', 'b'])
    expect(values).toEqual(['b', 'a'])
  })
})

describe('the canonical form', () => {
  it('orders strings by code point, where JavaScript orders them by UTF-16 unit', () => {
    // U+1F600 is written with the surrogate D83D, which is below U+FF21.
    expect('😀' < 'Ａ').toBe(true)
    expect(compareCodePoints('😀', 'Ａ')).toBeGreaterThan(0)

    expect(['a', 'B', '9', '10', 'é', ''].sort(compareCodePoints)).toEqual([
      '',
      '10',
      '9',
      'B',
      'a',
      'é',
    ])
    // The beginning of a string comes before the string.
    expect(compareCodePoints('ab', 'abc')).toBeLessThan(0)
    expect(compareCodePoints('abc', 'abc')).toBe(0)
  })

  it('makes a spec built by hand canonical, whoever built it', () => {
    const spec: ListSpec = {
      ...emptyListSpec('booking'),
      filters: [
        {
          field: 'status',
          op: 'not_in',
          values: ['rejected', 'canceled', 'rejected'],
        },
        {
          field: 'endDate',
          op: 'between',
          values: ['2026-11-01', '2026-11-30'],
        },
        { field: 'status', op: 'not_in', values: ['canceled', 'rejected'] },
      ],
      sort: [
        { field: 'endDate', dir: 'asc' },
        { field: 'createdAt', dir: 'desc' },
      ],
    }

    expect(toCanonicalJson(spec)).toBe(
      '{"v":1,"entity":"booking","filters":[' +
        '{"field":"endDate","op":"between","values":["2026-11-01","2026-11-30"]},' +
        '{"field":"status","op":"not_in","values":["canceled","rejected"]}],' +
        '"sort":[{"field":"endDate","dir":"asc"},{"field":"createdAt","dir":"desc"}]}'
    )
    // Whatever order the keys were assembled in.
    expect(
      toCanonicalJson({
        columns: null,
        where: null,
        sort: [{ dir: 'desc', field: 'createdAt' }],
        filters: [{ values: ['false'], op: 'in', field: 'enabled' }],
        groupBy: null,
        includeDemo: false,
        search: '',
        entity: 'user',
        v: 1,
      })
    ).toBe(
      '{"v":1,"entity":"user","filters":[{"field":"enabled","op":"in","values":["false"]}],' +
        '"sort":[{"field":"createdAt","dir":"desc"}]}'
    )
  })

  it('tells two specs apart by what they show, not by how they were written', () => {
    const a = parseListSpec({
      v: 1,
      entity: 'user',
      filters: [
        { field: 'enabled', op: 'in', values: ['false'] },
        { field: 'city', op: 'in', values: ['Roubaix', 'Lille'] },
      ],
    })
    const b = parseListSpec({
      entity: 'user',
      v: 1,
      search: '',
      filters: [
        { op: 'in', field: 'city', values: ['Lille', 'Roubaix', 'Lille'] },
        { field: 'enabled', op: 'in', values: ['false'] },
      ],
      sort: [],
    })
    expect(isSameSpec(a, b)).toBe(true)

    // The order of sort keys is meaning, not presentation.
    const byNameThenDate = parseListSpec({
      v: 1,
      entity: 'user',
      sort: [{ field: 'lastname' }, { field: 'createdAt' }],
    })
    const byDateThenName = parseListSpec({
      v: 1,
      entity: 'user',
      sort: [{ field: 'createdAt' }, { field: 'lastname' }],
    })
    expect(isSameSpec(byNameThenDate, byDateThenName)).toBe(false)

    // Strings are compared as written, and the entity is part of the spec.
    expect(
      isSameSpec(
        { ...emptyListSpec('user'), search: 'Dupont' },
        { ...emptyListSpec('user'), search: 'dupont' }
      )
    ).toBe(false)
    expect(isSameSpec(emptyListSpec('user'), emptyListSpec('community'))).toBe(
      false
    )
  })
})
