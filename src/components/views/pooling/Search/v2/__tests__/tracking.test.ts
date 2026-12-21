import { describe, expect, it } from 'vitest'

import {
  activeFilterKeys,
  describeSearch,
  isActualSearch,
  searchPatchEvents,
} from '../tracking'
import { parseUrl } from './parseUrl'

describe('describeSearch', () => {
  it('summarises a search without any identifier', () => {
    const summary = describeSearch(
      parseUrl(
        '/pooling?q=%20barnum%20&for=lvc&in=c:lvc,c:qcr,n:grand-lyon&cat=sono&free=1&view=map&page=2'
      )
    )

    expect(summary).toEqual({
      search_type: 'materials',
      search_version: 'v2',
      user_authenticated: true,
      new_search_flag: true,
      search_terms: 'barnum',
      has_query: true,
      filters: 'in,cat,free',
      filter_count: 3,
      category_count: 1,
      where_circle_count: 2,
      where_network_count: 1,
      view: 'map',
      sort: 'relevance',
      page: 2,
    })
    const values = Object.values(summary).join(' ')
    expect(values).not.toContain('lvc')
    expect(values).not.toContain('grand-lyon')
  })

  it('says nothing of the legacy "for whom", never applied (COM-269)', () => {
    expect(describeSearch(parseUrl('/pooling?for=lvc'))).toEqual(
      describeSearch(parseUrl('/pooling'))
    )
  })
})

describe('isActualSearch', () => {
  it('leaves out the bare listing, as the old search did', () => {
    expect(isActualSearch(describeSearch(parseUrl('/pooling')))).toBe(false)
    expect(
      isActualSearch(describeSearch(parseUrl('/pooling?q=%20&page=2&view=map')))
    ).toBe(false)
  })

  it('counts a query or a filter', () => {
    expect(isActualSearch(describeSearch(parseUrl('/pooling?q=barnum')))).toBe(
      true
    )
    expect(isActualSearch(describeSearch(parseUrl('/pooling?free=1')))).toBe(
      true
    )
  })
})

describe('activeFilterKeys', () => {
  it('ignores presentation keys and defaults', () => {
    expect(
      activeFilterKeys(
        parseUrl('/pooling?q=x&sort=price&view=map&page=4&preview=y')
      )
    ).toEqual([])
  })
})

describe('searchPatchEvents', () => {
  const state = parseUrl('/pooling?cat=sono&view=grid')

  it('reports an added, a changed and a removed filter', () => {
    expect(searchPatchEvents(state, { free: true })).toEqual([
      {
        event: 'search_filter_applied',
        properties: { filter: 'free', action: 'added', filter_count: 2 },
      },
    ])
    expect(searchPatchEvents(state, { cat: ['mobilier'] })).toEqual([
      {
        event: 'search_filter_applied',
        properties: { filter: 'cat', action: 'changed', filter_count: 1 },
      },
    ])
    expect(searchPatchEvents(state, { cat: null })).toEqual([
      {
        event: 'search_filter_applied',
        properties: { filter: 'cat', action: 'removed', filter_count: 0 },
      },
    ])
  })

  it('reports nothing when a filter does not change', () => {
    expect(searchPatchEvents(state, { cat: ['sono'], free: false })).toEqual([])
    expect(searchPatchEvents(state, { q: 'barnum', page: 2 })).toEqual([])
  })

  it('reports view changes, including a reset to the default', () => {
    expect(searchPatchEvents(state, { view: 'map' })).toEqual([
      {
        event: 'search_view_changed',
        properties: { from: 'grid', to: 'map' },
      },
    ])
    const mapState = parseUrl('/pooling?view=map')
    expect(searchPatchEvents(mapState, { view: null })).toEqual([
      {
        event: 'search_view_changed',
        properties: { from: 'map', to: 'grid' },
      },
    ])
    expect(searchPatchEvents(state, { view: 'grid' })).toEqual([])
  })
})
