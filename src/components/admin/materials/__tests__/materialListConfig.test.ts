import { describe, expect, it } from 'vitest'

import definition from '@/components/admin/list/core/__fixtures__/list-definition-material.json'
import { itRendersTheDefinition } from '@/components/admin/list/core/__tests__/configContract'
import { fieldOf } from '@/components/admin/list/core/entityConfig'
import { initialViewOf } from '@/components/admin/list/useListUrlState'

import { materialSlugOfId } from '../adminMaterialListRow'
import { MATERIAL_LIST_CONFIG as config } from '../materialListConfig'

describe('the materials list config', () => {
  itRendersTheDefinition(config, definition)

  it('opens on the whole catalogue: the bare URL is the empty spec', () => {
    expect(config.defaultViews[0]).toMatchObject({ id: 'catalogue', spec: {} })
    expect(initialViewOf(config, {})).toBeNull()
  })

  it('tiles the three statuses the server stores', () => {
    expect(config.tiles?.fields).toEqual(['status'])
    expect(config.tiles?.tiles.map(({ id }) => id)).toEqual([
      'all',
      'draft',
      'published',
      'paused',
    ])
  })

  it('has the quick filters of care, « jamais réservé » as bookingsCount eq 0', () => {
    expect(config.quickFilters.map(({ id }) => id)).toEqual([
      'noPhoto',
      'neverBooked',
      'templates',
      'drafts',
    ])
    expect(
      config.quickFilters.find(({ id }) => id === 'neverBooked')?.filters
    ).toEqual([{ field: 'bookingsCount', op: 'eq', values: ['0'] }])
  })

  it('looks up categories and networks by slug, and groups by them as pairs', () => {
    expect(fieldOf(config, 'category')?.values?.source).toBe('category')
    expect(fieldOf(config, 'network')?.values?.source).toBe('network')
    expect(
      config.fields.filter((field) => field.groupable).map(({ id }) => id)
    ).toEqual([
      'status',
      'isTemplate',
      'category',
      'ownerCommunity',
      'network',
      'hasPhoto',
    ])
    expect(
      config.fields
        .filter((field) => field.groupable && field.multiValued)
        .map(({ id }) => id)
    ).toEqual(['category', 'network'])
  })

  it('counts and groups by the owning community, a single-valued field', () => {
    expect(fieldOf(config, 'ownerCommunity')).toMatchObject({
      facetable: true,
      groupable: true,
    })
    expect(fieldOf(config, 'ownerCommunity')?.multiValued).toBeFalsy()
  })

  it('reads the slug out of a material IRI', () => {
    expect(materialSlugOfId('/materials/perceuse-bosch')).toBe('perceuse-bosch')
    expect(materialSlugOfId('/api/materials/scie%20sauteuse')).toBe(
      'scie sauteuse'
    )
  })
})
