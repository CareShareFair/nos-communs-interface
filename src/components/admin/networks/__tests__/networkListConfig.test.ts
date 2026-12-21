import { describe, expect, it } from 'vitest'

import definition from '@/components/admin/list/core/__fixtures__/list-definition-network.json'
import { itRendersTheDefinition } from '@/components/admin/list/core/__tests__/configContract'
import { canonicalise } from '@/components/admin/list/core/canonicalise'
import { fieldOf } from '@/components/admin/list/core/entityConfig'
import { emptyListSpec } from '@/components/admin/list/core/listSpec'
import { initialViewOf } from '@/components/admin/list/useListUrlState'

import { NETWORK_LIST_CONFIG as config } from '../networkListConfig'

describe('the networks list config', () => {
  itRendersTheDefinition(config, definition)

  it('opens on the networks that are not disabled: the server lists them all', () => {
    expect(config.defaultViews[0].spec).toEqual({
      filters: [{ field: 'disabled', op: 'in', values: ['false'] }],
    })
    const initial = initialViewOf(config, {})
    expect(initial?.id).toBe('active')
    expect(initial?.spec).toEqual(
      canonicalise({
        ...emptyListSpec('network'),
        filters: [{ field: 'disabled', op: 'in', values: ['false'] }],
      })
    )
    // A URL that says anything about the list is taken as it is.
    expect(initialViewOf(config, { view: 'all' })).toBeNull()
    expect(initialViewOf(config, { f: ['template.in.true'] })).toBeNull()
    expect(
      initialViewOf(config, { peek: '/api/networks/1' } as never)?.id
    ).toBe('active')
  })

  it('tiles the access state with the words of support, never billing', () => {
    expect(config.tiles?.fields).toEqual(['access'])
    expect(
      fieldOf(config, 'access')?.choices?.map(({ value }) => value)
    ).toEqual(['open', 'grace', 'cut'])
    expect(fieldOf(config, 'access')?.labelKey).toBe(
      'admin:list.networks.fields.access'
    )
  })

  it('has the quick filters of support', () => {
    expect(config.quickFilters.map(({ id }) => id)).toEqual([
      'dedicated',
      'templates',
      'noMembers',
      'noCommunities',
      'recent',
    ])
  })
})
