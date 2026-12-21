import { describe, expect, it } from 'vitest'

import {
  parseFacetsJson,
  parseIgnoredScope,
  parseSearchCenter,
} from '../searchFacets'

describe('parseFacetsJson', () => {
  it('reads the counters and drops malformed entries', () => {
    const json = JSON.stringify({
      categories: [
        { id: 'c1', slug: 'sono', label: 'Sono', parentId: null, count: 4 },
        { slug: 'broken' },
      ],
      circles: [{ slug: 'lvc', name: 'LVC', count: 3 }, { slug: 'x' }],
      networks: [
        { id: 'n1', slug: 'crp', name: 'CRP', count: 7 },
        { slug: 'no-id', name: 'No id', count: 1 },
      ],
    })

    expect(parseFacetsJson(json)).toEqual({
      categories: [
        { id: 'c1', slug: 'sono', label: 'Sono', parentId: null, count: 4 },
      ],
      circles: [{ slug: 'lvc', name: 'LVC', count: 3 }],
      networks: [{ id: 'n1', slug: 'crp', name: 'CRP', count: 7 }],
      toggles: {
        free: null,
        withoutDeposit: null,
        withPhotos: null,
        addedThisMonth: null,
        mine: null,
        coManaged: null,
        lentToCommunities: null,
        lentToMembers: null,
      },
    })
  })

  it('reads the counters of the price, relation and other criteria', () => {
    const json = JSON.stringify({
      categories: [],
      circles: [],
      networks: [],
      free: 12,
      withoutDeposit: 30,
      withPhotos: 25,
      addedThisMonth: 4,
      mine: 3,
      coManaged: '2',
      lentToCommunities: 5,
      lentToMembers: 8,
    })

    expect(parseFacetsJson(json)?.toggles).toEqual({
      free: 12,
      withoutDeposit: 30,
      withPhotos: 25,
      addedThisMonth: 4,
      mine: 3,
      coManaged: null,
      lentToCommunities: 5,
      lentToMembers: 8,
    })
  })

  it.each([['null'], ['not json'], [''], [undefined]])(
    'reads %s as no counters',
    (json) => {
      expect(parseFacetsJson(json)).toBeNull()
    }
  )
})

describe('parseIgnoredScope', () => {
  it('reads scope.ignored', () => {
    const json = JSON.stringify({
      scope: { requested: [], applied: [], ignored: ['/networks/x', 3] },
    })

    expect(parseIgnoredScope(json)).toEqual(['/networks/x'])
  })

  it('is empty for a missing or malformed context', () => {
    expect(parseIgnoredScope('{}')).toEqual([])
    expect(parseIgnoredScope('oops')).toEqual([])
    expect(parseIgnoredScope(null)).toEqual([])
  })
})

describe('parseSearchCenter', () => {
  it('reads the centre the API measured from', () => {
    expect(
      parseSearchCenter(
        JSON.stringify({
          center: {
            source: 'circle',
            lat: 45.76,
            lng: 4.83,
            circleSlug: 'lvc',
          },
        })
      )
    ).toEqual({ source: 'circle', lat: 45.76, lng: 4.83, circleSlug: 'lvc' })
    expect(
      parseSearchCenter(
        JSON.stringify({ center: { source: 'user', lat: 45, lng: 4 } })
      )
    ).toEqual({ source: 'user', lat: 45, lng: 4, circleSlug: null })
  })

  it('reads no centre as null', () => {
    for (const json of [
      JSON.stringify({ center: { source: null, lat: null, lng: null } }),
      JSON.stringify({ center: { source: 'mars', lat: 1, lng: 2 } }),
      JSON.stringify({ scope: {} }),
      'not json',
      null,
    ]) {
      expect(parseSearchCenter(json)).toBeNull()
    }
  })
})
