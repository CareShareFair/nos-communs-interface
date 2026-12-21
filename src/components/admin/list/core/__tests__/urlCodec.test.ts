import { describe, expect, it } from 'vitest'

import rawFixtures from '../__fixtures__/list-spec-v1.json'
import { isSameSpec, toCanonicalJson } from '../canonicalise'
import { emptyListSpec, type ListEntity, type ListSpec } from '../listSpec'
import { parseListSpec, parseListSpecTolerant } from '../parseListSpec'
import {
  carryOf,
  decodeClause,
  decodeListUrl,
  EMPTY_LIST_URL_PARAMS,
  encodeClause,
  encodeListUrl,
  type ListUrlParams,
  listUrlParamsFrom,
  toListSearchString,
} from '../urlCodec'

interface Fixtures {
  valid: Array<{ name: string; input: unknown }>
  invalid: Array<{
    name: string
    input: unknown
    tolerant: { canonical: unknown } | null
  }>
}
const fixtures = rawFixtures as unknown as Fixtures

/** Through the URL and back, as a browser would: query string, then parameters. */
const viaUrl = (spec: ListSpec) =>
  decodeListUrl(
    spec.entity,
    listUrlParamsFrom(
      new URLSearchParams(toListSearchString(encodeListUrl(spec)))
    )
  )

const params = (patch: Partial<ListUrlParams>): ListUrlParams => ({
  ...EMPTY_LIST_URL_PARAMS,
  ...patch,
})

describe('a clause in the URL', () => {
  it('writes an operator without values as field.op', () => {
    expect(encodeClause({ field: 'phone', op: 'is_empty', values: [] })).toBe(
      'phone.is_empty'
    )
  })

  it('escapes the backslash and the comma, never the dot', () => {
    const filter = {
      field: 'email',
      op: 'in' as const,
      values: ['a,b', 'c\\d', 'jean.dupont@example.org'],
    }
    const written = encodeClause(filter)
    expect(written).toBe('email.in.a\\,b,c\\\\d,jean.dupont@example.org')
    expect(decodeClause(written)).toEqual(filter)
  })

  it('splits on the first two dots only, so values keep theirs', () => {
    expect(decodeClause('email.contains.jean.dupont@x.fr')).toEqual({
      field: 'email',
      op: 'contains',
      values: ['jean.dupont@x.fr'],
    })
  })

  it('cannot read a clause without a dot or with a broken escape', () => {
    expect(decodeClause('enabled')).toBeNull()
    expect(decodeClause('lastname.contains.a\\b')).toBeNull()
    expect(decodeClause('lastname.contains.trailing\\')).toBeNull()
  })
})

describe('round trips on the shared fixtures', () => {
  it.each(fixtures.valid.map((item) => [item.name, item.input] as const))(
    'valid: %s',
    (_name, input) => {
      const spec = parseListSpec(input)
      const decoded = viaUrl(spec)
      expect(decoded.dropped).toEqual([])
      expect(decoded.isComplete).toBe(true)
      expect(toCanonicalJson(decoded.spec)).toBe(toCanonicalJson(spec))
    }
  )

  it.each(
    fixtures.invalid
      .filter((item) => item.tolerant !== null)
      .map((item) => [item.name, item.input] as const)
  )('what tolerant parsing keeps of: %s', (_name, input) => {
    const { spec } = parseListSpecTolerant(input)
    expect(toCanonicalJson(viaUrl(spec).spec)).toBe(toCanonicalJson(spec))
  })

  it('writes one spec as one URL, whatever the order of its clauses', () => {
    const a: ListSpec = {
      ...emptyListSpec('user'),
      filters: [
        { field: 'enabled', op: 'in', values: ['true', 'false'] },
        { field: 'createdAt', op: 'last', values: ['30d'] },
      ],
    }
    const b: ListSpec = { ...a, filters: [...a.filters].reverse() }
    expect(toListSearchString(encodeListUrl(a))).toBe(
      toListSearchString(encodeListUrl(b))
    )
    expect(toListSearchString(encodeListUrl(a))).toBe(
      'f=createdAt.last.30d&f=enabled.in.false%2Ctrue'
    )
  })
})

describe('the other parameters', () => {
  const entity: ListEntity = 'user'

  it('reads the example of the contract', () => {
    const search = new URLSearchParams(
      'view=inactive&q=dupont&f=enabled.in.false&f=createdAt.last.30d&sort=-createdAt,lastname&group=enabled&demo=1&page=2&peek=abc'
    )
    const decoded = decodeListUrl(entity, listUrlParamsFrom(search))
    expect(decoded.isComplete).toBe(true)
    expect(decoded.view).toBe('inactive')
    expect(decoded.page).toBe(2)
    expect(decoded.peek).toBe('abc')
    expect(decoded.spec).toMatchObject({
      search: 'dupont',
      includeDemo: true,
      groupBy: 'enabled',
      sort: [
        { field: 'createdAt', dir: 'desc' },
        { field: 'lastname', dir: 'asc' },
      ],
    })
    expect(toListSearchString(encodeListUrl(decoded.spec, decoded))).toBe(
      'view=inactive&q=dupont&f=createdAt.last.30d&f=enabled.in.false&sort=-createdAt%2Clastname&group=enabled&demo=1&page=2&peek=abc'
    )
  })

  it('leaves defaults and page 1 out', () => {
    expect(
      toListSearchString(encodeListUrl(emptyListSpec(entity), { page: 1 }))
    ).toBe('')
  })

  it('reads an unreadable page as page 1', () => {
    for (const page of ['0', '-2', 'abc', '1.5'])
      expect(decodeListUrl(entity, params({ page })).page).toBe(1)
  })
})

describe('tolerant reading', () => {
  const entity: ListEntity = 'user'

  it('drops and reports each clause it cannot read, keeps the others', () => {
    const decoded = decodeListUrl(
      entity,
      params({
        f: [
          'enabled.in.false',
          'nodot',
          'lastname.is.dupont',
          'createdAt.last.30x',
        ],
      })
    )
    expect(decoded.spec.filters).toEqual([
      { field: 'enabled', op: 'in', values: ['false'] },
    ])
    expect(decoded.dropped).toEqual([
      { param: 'f', raw: 'nodot', reason: 'unreadable' },
      { param: 'f', raw: 'lastname.is.dupont', reason: 'unknown_op' },
      { param: 'f', raw: 'createdAt.last.30x', reason: 'bad_value' },
    ])
    expect(decoded.isComplete).toBe(false)
  })

  it('never ignores a w= it cannot read: the tree is reported as not applied', () => {
    const decoded = decodeListUrl(entity, params({ w: 'any(a,b)' }))
    expect(decoded.dropped).toEqual([
      { param: 'w', raw: 'any(a,b)', reason: 'unreadable' },
    ])
    expect(decoded.isComplete).toBe(false)

    // Readable JSON, but a tree the parser refuses: dropped whole, with the parser's reason.
    const tooDeep = JSON.stringify({
      and: [{ or: [{ and: ['enabled.in.false'] }] }],
    })
    expect(decodeListUrl(entity, params({ w: tooDeep })).dropped).toEqual([
      { param: 'w', raw: tooDeep, reason: 'too_deep' },
    ])
  })

  it('reports a sort key it cannot read and keeps the others', () => {
    const decoded = decodeListUrl(entity, params({ sort: 'lastname,,-' }))
    expect(decoded.spec.sort).toEqual([{ field: 'lastname', dir: 'asc' }])
    expect(decoded.dropped.map(({ param }) => param)).toEqual(['sort', 'sort'])
  })

  it('reports a demo value other than 1', () => {
    const decoded = decodeListUrl(entity, params({ demo: 'yes' }))
    expect(decoded.spec.includeDemo).toBe(false)
    expect(decoded.dropped).toEqual([
      { param: 'demo', raw: 'yes', reason: 'bad_type' },
    ])
  })

  it('writes the losses back on the next change, until removed on purpose', () => {
    const decoded = decodeListUrl(
      entity,
      params({ f: ['enabled.in.false', 'nodot'], w: 'tree' })
    )
    const next = encodeListUrl(
      { ...decoded.spec, search: 'dupont' },
      {},
      carryOf(decoded.dropped)
    )
    expect(next.f).toEqual(['enabled.in.false', 'nodot'])
    expect(next.w).toBe('tree')
    expect(encodeListUrl(decoded.spec).w).toBeNull()
  })

  it('carries the AND/OR tree in w=, clauses in their f= form, both ways', () => {
    const spec = {
      ...emptyListSpec('user'),
      filters: [{ field: 'enabled', op: 'in', values: ['true'] }],
      where: {
        or: [
          { field: 'lastname', op: 'contains', values: ['du,pont'] },
          {
            and: [
              { field: 'city', op: 'in', values: ['Lille', 'Arras'] },
              { field: 'createdAt', op: 'last', values: ['30d'] },
            ],
          },
          { field: 'city', op: 'is_empty', values: [] },
        ],
      },
    } as const satisfies ListSpec
    const written = encodeListUrl(spec)
    expect(written.w).toBe(
      '{"or":["city.is_empty","lastname.contains.du\\\\,pont",{"and":["city.in.Arras,Lille","createdAt.last.30d"]}]}'
    )
    expect(written.f).toEqual(['enabled.in.true'])

    const search = toListSearchString(written)
    const decoded = decodeListUrl(
      entity,
      listUrlParamsFrom(new URLSearchParams(search))
    )
    expect(decoded.isComplete).toBe(true)
    expect(isSameSpec(decoded.spec, spec)).toBe(true)
    expect(encodeListUrl(decoded.spec).w).toBe(written.w)
  })

  it('keeps reading the links written before the tree existed', () => {
    const decoded = decodeListUrl(
      entity,
      params({ f: ['enabled.in.false'], sort: '-createdAt' })
    )
    expect(decoded.isComplete).toBe(true)
    expect(decoded.spec.where).toBeNull()
    expect(encodeListUrl(decoded.spec).w).toBeNull()
  })
})
