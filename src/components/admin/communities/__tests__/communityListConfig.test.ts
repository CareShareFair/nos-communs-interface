import { describe, expect, it } from 'vitest'

import definition from '@/components/admin/list/core/__fixtures__/list-definition-community.json'
import { itRendersTheDefinition } from '@/components/admin/list/core/__tests__/configContract'
import { fieldOf } from '@/components/admin/list/core/entityConfig'
import { initialViewOf } from '@/components/admin/list/useListUrlState'

import {
  COMMUNITY_LIST_CONFIG as config,
  COMMUNITY_TYPES,
} from '../communityListConfig'

describe('the communities list config', () => {
  itRendersTheDefinition(config, definition)

  it('opens on the empty spec', () => {
    expect(config.defaultViews[0].spec).toEqual({})
    expect(initialViewOf(config, {})).toBeNull()
  })

  it('offers every community type the server knows', () => {
    const server = definition.fields.find(({ key }) => key === 'type')
    expect([...COMMUNITY_TYPES]).toEqual(server?.choices)
  })

  it('tiles the vitality', () => {
    expect(config.tiles?.fields).toEqual(['vitality'])
    expect(
      fieldOf(config, 'vitality')?.choices?.map(({ value }) => value)
    ).toEqual(['new', 'active', 'asleep'])
  })

  it('never sorts nor counts by network, which a community holds several of', () => {
    for (const id of ['networkName', 'networkSlug']) {
      expect(fieldOf(config, id)?.sortable, id).toBeFalsy()
      expect(fieldOf(config, id)?.facetable, id).toBeFalsy()
    }
  })
})
