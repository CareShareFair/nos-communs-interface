import { describe, expect, it } from 'vitest'

import {
  appliedGeoKeys,
  boundsToBbox,
  effectiveAround,
  ignoredGeoKeys,
  parseAround,
  pointAround,
  rejectedAround,
  toGeoVariables,
} from '../geoArgs'
import {
  criteriaFromState,
  criteriaToJson,
  savedSearchPath,
} from '../saved/savedSearchCriteria'
import {
  appliedSearchKeys,
  toSearchFacetsVariables,
  toSearchMaterialsVariables,
} from '../searchArgs'
import { parseUrl } from './parseUrl'

const geoOf = (url: string) => toGeoVariables(parseUrl(url))

describe('parseAround', () => {
  it('reads each origin', () => {
    expect(parseAround('c:lvc')).toEqual({ kind: 'circle', slug: 'lvc' })
    expect(parseAround('me')).toEqual({ kind: 'me' })
    expect(parseAround('map')).toEqual({ kind: 'map' })
    expect(parseAround('45.76,4.83')).toEqual({
      kind: 'point',
      lat: 45.76,
      lng: 4.83,
    })
  })

  it('reads anything else as the default centre', () => {
    for (const value of [null, '', 'c:', 'paris', '95,4', '45,200', '1,2,3']) {
      expect(parseAround(value)).toBeNull()
    }
  })
})

describe('effectiveAround', () => {
  it('keeps the map area only with its bbox', () => {
    expect(
      effectiveAround(parseUrl('/pooling?around=map&bbox=4.7,45.7,4.9,45.8'))
    ).toBe('map')
    expect(effectiveAround(parseUrl('/pooling?around=map'))).toBeNull()
    expect(
      effectiveAround(parseUrl('/pooling?around=map&bbox=4.7,45.8,4.9,45.7'))
    ).toBeNull()
  })

  it('keeps every other origin as it is', () => {
    expect(effectiveAround(parseUrl('/pooling?around=c:lvc'))).toBe('c:lvc')
    expect(effectiveAround(parseUrl('/pooling?around=me'))).toBe('me')
    expect(effectiveAround(parseUrl('/pooling'))).toBeNull()
  })
})

describe('a saved search of a map area', () => {
  it('reopens around the default centre, its bbox not being saved', () => {
    const searched = parseUrl(
      '/pooling?q=chaises&around=map&bbox=4.7,45.7,4.9,45.8&view=map'
    )
    const reopened = parseUrl(
      savedSearchPath({
        criteriaJson: criteriaToJson(criteriaFromState(searched)),
      })
    )

    expect(reopened.bbox).toBeNull()
    expect(effectiveAround(reopened)).toBeNull()
    expect(toGeoVariables(reopened)).toEqual({})
  })
})

describe('toGeoVariables', () => {
  it('sends nothing for the default search', () => {
    expect(geoOf('/pooling')).toEqual({})
  })

  it('sends a radius around the default centre', () => {
    expect(geoOf('/pooling?radius=12')).toEqual({ radiusKm: 12 })
  })

  it('maps each origin to its argument', () => {
    expect(geoOf('/pooling?around=c:lvc&radius=12')).toEqual({
      aroundCircleSlug: 'lvc',
      radiusKm: 12,
    })
    expect(geoOf('/pooling?around=me')).toEqual({ center: 'me' })
    expect(geoOf('/pooling?around=45.76,4.83&radius=5')).toEqual({
      center: '45.76,4.83',
      radiusKm: 5,
    })
  })

  it('bounds the map area by its bbox, without the radius', () => {
    expect(
      geoOf('/pooling?around=map&bbox=4.7,45.7,4.9,45.8&radius=12')
    ).toEqual({ bbox: '4.7,45.7,4.9,45.8' })
    expect(geoOf('/pooling?around=map')).toEqual({})
  })

  it('reads the map area without a usable bbox as the default centre', () => {
    expect(geoOf('/pooling?around=map&radius=12')).toEqual({ radiusKm: 12 })
    // South above north: the bbox is unreadable.
    expect(
      geoOf('/pooling?around=map&bbox=4.7,45.8,4.9,45.7&radius=12')
    ).toEqual({ radiusKm: 12 })
  })

  it('does not send a bbox left without the map area', () => {
    expect(geoOf('/pooling?bbox=4.7,45.7,4.9,45.8')).toEqual({})
  })
})

describe('the geography in the search and facets variables', () => {
  it('sends the same geography to both, and lists it as applied', () => {
    const variables = toSearchMaterialsVariables(
      parseUrl('/pooling?around=c:lvc&radius=12&sort=distance'),
      new Set()
    )

    expect(variables).toMatchObject({
      aroundCircleSlug: 'lvc',
      radiusKm: 12,
      sort: 'distance',
    })
    expect(toSearchFacetsVariables(variables)).toMatchObject({
      aroundCircleSlug: 'lvc',
      radiusKm: 12,
    })
    expect(toSearchFacetsVariables(variables)).not.toHaveProperty('sort')
    expect(appliedSearchKeys(variables)).toEqual(new Set(['around', 'radius']))
  })

  it('lists the map area as applied', () => {
    const variables = toSearchMaterialsVariables(
      parseUrl('/pooling?around=map&bbox=4.7,45.7,4.9,45.8'),
      new Set()
    )

    expect(appliedSearchKeys(variables)).toEqual(new Set(['around', 'bbox']))
    expect(toSearchFacetsVariables(variables).bbox).toBe('4.7,45.7,4.9,45.8')
  })
})

describe('appliedGeoKeys / ignoredGeoKeys', () => {
  it('lists the keys sent', () => {
    expect(appliedGeoKeys({ radiusKm: 5 })).toEqual(['radius'])
    expect(appliedGeoKeys({ center: 'me' })).toEqual(['around'])
  })

  it('maps the ignored arguments back to their URL keys', () => {
    expect(
      ignoredGeoKeys(['n:grand-lyon', 'radiusKm', 'aroundCircleSlug:lvc'])
    ).toEqual(new Set(['radius', 'around']))
    expect(ignoredGeoKeys(['bbox', 'center'])).toEqual(
      new Set(['bbox', 'around'])
    )
  })
})

describe('rejectedAround', () => {
  it('rejects an origin the API could not use', () => {
    expect(rejectedAround('c:lvc', ['aroundCircleSlug:lvc'])).toBe(true)
    expect(rejectedAround('c:lvc', ['aroundCircleSlug:qcr'])).toBe(false)
    expect(rejectedAround('me', ['center', 'radiusKm'])).toBe(true)
    expect(rejectedAround('45.7,4.8', ['center'])).toBe(true)
    expect(rejectedAround(null, ['center'])).toBe(false)
    expect(rejectedAround('map', ['bbox'])).toBe(false)
  })
})

describe('boundsToBbox / pointAround', () => {
  it('rounds the bounds outwards to 4 decimals', () => {
    expect(boundsToBbox(4.712345, 45.700049, 4.912341, 45.800001)).toEqual([
      4.7123, 45.7, 4.9124, 45.8001,
    ])
    expect(boundsToBbox(-10, -90.00001, 10, 90.00001)).toEqual([
      -10, -90, 10, 90,
    ])
  })

  it('writes a point with 5 decimals', () => {
    expect(pointAround(45.7640431, 4.8356591)).toBe('45.76404,4.83566')
  })
})
