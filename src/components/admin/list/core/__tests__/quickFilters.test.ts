import { describe, expect, it } from 'vitest'

import { USER_LIST_CONFIG as config } from '@/components/admin/users/userListConfig'

import type { ListPreset } from '../entityConfig'
import { emptyListSpec, type ListSpec } from '../listSpec'
import { isQuickFilterActive, toggleQuickFilter } from '../quickFilters'

const preset = (id: string): ListPreset =>
  config.quickFilters.find((item) => item.id === id) as ListPreset

const empty = emptyListSpec('user')

describe('quick filters', () => {
  it('offers the users shortcuts the redesign asks for', () => {
    expect(config.quickFilters.map(({ id }) => id)).toEqual(
      expect.arrayContaining(['inactive90', 'noTotp', 'termsNotAccepted'])
    )
  })

  it('adds its clauses, and removes exactly them on a second click', () => {
    const base: ListSpec = {
      ...empty,
      search: 'du',
      filters: [{ field: 'enabled', op: 'in', values: ['false'] }],
    }
    const on = toggleQuickFilter(base, preset('noTotp'))
    expect(on.filters).toEqual([
      { field: 'enabled', op: 'in', values: ['false'] },
      { field: 'totpEnabled', op: 'in', values: ['false'] },
    ])
    expect(on.search).toBe('du')
    expect(isQuickFilterActive(on, preset('noTotp'))).toBe(true)

    const off = toggleQuickFilter(on, preset('noTotp'))
    expect(off.filters).toEqual(base.filters)
    expect(isQuickFilterActive(off, preset('noTotp'))).toBe(false)
  })

  it('stacks shortcuts on different fields', () => {
    const both = toggleQuickFilter(
      toggleQuickFilter(empty, preset('inactive90')),
      preset('termsNotAccepted')
    )
    expect(isQuickFilterActive(both, preset('inactive90'))).toBe(true)
    expect(isQuickFilterActive(both, preset('termsNotAccepted'))).toBe(true)
    expect(both.filters).toContainEqual({
      field: 'termsAcceptedAt',
      op: 'is_empty',
      values: [],
    })
    expect(both.filters).toContainEqual({
      field: 'lastLoginAt',
      op: 'older_than',
      values: ['90d'],
    })
  })

  it('replaces another condition on the same field instead of stacking a contradiction', () => {
    const yes: ListSpec = {
      ...empty,
      filters: [{ field: 'totpEnabled', op: 'in', values: ['true'] }],
    }
    expect(isQuickFilterActive(yes, preset('noTotp'))).toBe(false)
    expect(toggleQuickFilter(yes, preset('noTotp')).filters).toEqual([
      { field: 'totpEnabled', op: 'in', values: ['false'] },
    ])
  })
})
