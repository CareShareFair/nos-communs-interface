import { describe, expect, it } from 'vitest'

import { USER_LIST_CONFIG as config } from '@/components/admin/users/userListConfig'

import {
  applyEntityConfig,
  applyTile,
  isTileActive,
  withClause,
  withoutClause,
} from '../entityConfig'
import { emptyListSpec, type ListSpec } from '../listSpec'

const spec = (patch: Partial<ListSpec> = {}): ListSpec => ({
  ...emptyListSpec('user'),
  ...patch,
})

describe('applyEntityConfig', () => {
  it('keeps what the entity can apply', () => {
    const input = spec({
      search: 'du',
      includeDemo: true,
      filters: [{ field: 'enabled', op: 'in', values: ['false'] }],
      sort: [{ field: 'createdAt', dir: 'desc' }],
    })
    expect(applyEntityConfig(config, input)).toEqual({
      spec: input,
      dropped: [],
    })
  })

  it('drops and reports unknown fields, operators not accepted and unknown choices', () => {
    const { spec: kept, dropped } = applyEntityConfig(
      config,
      spec({
        filters: [
          { field: 'phoneNumber', op: 'contains', values: ['06'] },
          { field: 'createdAt', op: 'contains', values: ['2026'] },
          { field: 'enabled', op: 'in', values: ['maybe'] },
          { field: 'confirmed', op: 'in', values: ['true'] },
          { field: 'lastname', op: 'not_contains', values: ['du'] },
        ],
      })
    )
    expect(kept.filters).toEqual([
      { field: 'confirmed', op: 'in', values: ['true'] },
      { field: 'lastname', op: 'not_contains', values: ['du'] },
    ])
    expect(dropped.map(({ reason }) => reason).sort()).toEqual([
      'bad_value',
      'op_not_allowed',
      'unknown_field',
    ])
  })

  it('keeps several clauses on one field: the server intersects them', () => {
    const filters = [
      { field: 'lastname', op: 'contains', values: ['du'] },
      { field: 'lastname', op: 'not_contains', values: ['pont'] },
    ] as const
    const { spec: kept, dropped } = applyEntityConfig(
      config,
      spec({ filters: [...filters] })
    )
    expect(kept.filters).toEqual(filters)
    expect(dropped).toEqual([])
  })

  it('drops sorts it cannot run and keeps a count beside another key', () => {
    const { spec: kept, dropped } = applyEntityConfig(
      config,
      spec({
        sort: [
          { field: 'createdAt', dir: 'desc' },
          { field: 'managedMaterialsCount', dir: 'desc' },
          { field: 'firstname', dir: 'asc' },
        ],
        // Dates are sorted but not counted: no group by them.
        groupBy: 'createdAt',
      })
    )
    expect(kept.sort).toEqual([
      { field: 'createdAt', dir: 'desc' },
      { field: 'managedMaterialsCount', dir: 'desc' },
    ])
    expect(kept.groupBy).toBeNull()
    expect(dropped.map(({ reason }) => reason)).toEqual([
      'not_sortable',
      'not_groupable',
    ])
  })
})

describe('tiles', () => {
  const group = config.tiles!
  const [all, enabled, disabled] = group.tiles

  it('replace the clauses on their fields and keep the others', () => {
    const current = spec({
      filters: [
        { field: 'enabled', op: 'not_in', values: ['true'] },
        { field: 'lastname', op: 'contains', values: ['du'] },
      ],
    })
    expect(applyTile(current, group, enabled).filters).toEqual([
      { field: 'enabled', op: 'in', values: ['true'] },
      { field: 'lastname', op: 'contains', values: ['du'] },
    ])
    expect(applyTile(current, group, all).filters).toEqual([
      { field: 'lastname', op: 'contains', values: ['du'] },
    ])
  })

  it('are active when the spec says exactly what they say', () => {
    const current = spec({
      filters: [{ field: 'enabled', op: 'in', values: ['false'] }],
    })
    expect(isTileActive(current, group, disabled)).toBe(true)
    expect(isTileActive(current, group, enabled)).toBe(false)
    expect(isTileActive(spec(), group, all)).toBe(true)
  })
})

describe('editing clauses', () => {
  it('adds, replaces and removes, in canonical order', () => {
    const one = withClause(spec(), {
      field: 'lastname',
      op: 'contains',
      values: ['du'],
    })
    const two = withClause(one, {
      field: 'enabled',
      op: 'in',
      values: ['false'],
    })
    expect(two.filters.map(({ field }) => field)).toEqual([
      'enabled',
      'lastname',
    ])
    const edited = withClause(
      two,
      { field: 'enabled', op: 'in', values: ['true'] },
      0
    )
    expect(edited.filters[0].values).toEqual(['true'])
    expect(withoutClause(edited, 0).filters.map(({ field }) => field)).toEqual([
      'lastname',
    ])
  })
})
