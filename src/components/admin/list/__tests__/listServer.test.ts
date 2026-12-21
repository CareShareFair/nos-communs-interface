import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { describe, expect, it } from 'vitest'

import { emptyListSpec, type ListSpec } from '../core/listSpec'
import { listRefusalOf, toSpecVariable, violationTarget } from '../listServer'
import { withoutRefused } from '../RefusalNotice'
import { parseFacets } from '../useAdminListCounts'

const refused = (extensions: Record<string, unknown>) =>
  new CombinedGraphQLErrors({
    data: { adminUsers: null },
    errors: [{ message: 'Invalid list spec', extensions }],
  })

const spec = (patch: Partial<ListSpec> = {}): ListSpec => ({
  ...emptyListSpec('user'),
  ...patch,
})

describe('the spec variable', () => {
  it('is the canonical form: defaults left out, clauses in canonical order', () => {
    expect(toSpecVariable(spec())).toEqual({ v: 1, entity: 'user' })
    expect(
      toSpecVariable(
        spec({
          filters: [
            { field: 'lastname', op: 'contains', values: ['du'] },
            { field: 'enabled', op: 'in', values: ['true', 'false'] },
          ],
        })
      )
    ).toEqual({
      v: 1,
      entity: 'user',
      filters: [
        { field: 'enabled', op: 'in', values: ['false', 'true'] },
        { field: 'lastname', op: 'contains', values: ['du'] },
      ],
    })
  })
})

describe('listRefusalOf', () => {
  it('reads the violations of a 422', () => {
    const violation = {
      path: 'filters[1].op',
      code: 'op_not_allowed',
      allowed: ['in', 'not_in'],
    }
    expect(
      listRefusalOf(refused({ status: 422, violations: [violation, 'junk'] }))
    ).toEqual({ kind: 'invalid', violations: [violation] })
  })

  it('reads a 403, and nothing else', () => {
    expect(listRefusalOf(refused({ status: 403 }))).toEqual({
      kind: 'forbidden',
    })
    expect(listRefusalOf(refused({ status: 500 }))).toBeNull()
    expect(listRefusalOf(new Error('network'))).toBeNull()
    expect(listRefusalOf(undefined)).toBeNull()
  })
})

describe('violations', () => {
  it('point at a clause or a sort key', () => {
    expect(violationTarget('filters[2].values[0]')).toEqual({
      kind: 'filter',
      index: 2,
    })
    expect(violationTarget('sort[0]')).toEqual({ kind: 'sort', index: 0 })
    expect(violationTarget('search')).toBeNull()
    expect(violationTarget('')).toBeNull()
  })

  it('remove what they point at, indexed in the canonical form sent', () => {
    const current = spec({
      filters: [
        { field: 'lastname', op: 'contains', values: ['du'] },
        { field: 'enabled', op: 'in', values: ['false'] },
      ],
      sort: [
        { field: 'createdAt', dir: 'desc' },
        { field: 'lastname', dir: 'asc' },
      ],
    })
    const next = withoutRefused(current, [
      // Canonical order: `enabled` first, then `lastname`.
      { path: 'filters[1].op', code: 'op_not_allowed' },
      { path: 'sort[1].field', code: 'not_sortable' },
      { path: 'search', code: 'too_long' },
    ])
    expect(next.filters).toEqual([
      { field: 'enabled', op: 'in', values: ['false'] },
    ])
    expect(next.sort).toEqual([{ field: 'createdAt', dir: 'desc' }])
  })
})

describe('parseFacets', () => {
  it('keeps well-formed buckets, the null one included', () => {
    expect(
      parseFacets(
        '{"city":[{"value":"Lille","count":12},{"value":null,"count":3},{"value":4,"count":1}],"enabled":"x"}'
      )
    ).toEqual({
      city: [
        { value: 'Lille', count: 12 },
        { value: null, count: 3 },
      ],
      enabled: [],
    })
    expect(parseFacets('not json')).toBeUndefined()
    expect(parseFacets(undefined)).toBeUndefined()
  })
})
