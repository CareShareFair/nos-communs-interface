import { describe, expect, it } from 'vitest'

import { geocodeUrl, parseGeocodeResponse } from '../mapbox'

describe('geocodeUrl', () => {
  it('asks Mapbox for the trimmed, encoded query with the options', () => {
    const url = new URL(
      geocodeUrl(' 12 rue de la Ré ', 'pk.token', {
        limit: 5,
        language: 'fr',
        proximity: { lat: 45.76, lng: 4.83 },
      })
    )

    expect(url.origin + url.pathname).toBe(
      'https://api.mapbox.com/geocoding/v5/mapbox.places/12%20rue%20de%20la%20R%C3%A9.json'
    )
    expect(Object.fromEntries(url.searchParams)).toEqual({
      access_token: 'pk.token',
      limit: '5',
      language: 'fr',
      proximity: '4.83,45.76',
      autocomplete: 'true',
    })
  })

  it('leaves the options out when not given', () => {
    const url = new URL(geocodeUrl('Lyon', 'pk.token'))

    expect([...url.searchParams.keys()]).toEqual([
      'access_token',
      'autocomplete',
    ])
  })
})

describe('parseGeocodeResponse', () => {
  it('reads each place as a label and a position', () => {
    expect(
      parseGeocodeResponse({
        features: [
          {
            id: 'address.1',
            place_name: '12 Rue X, 69001 Lyon, France',
            center: [4.83, 45.76],
          },
          { id: 'place.2', text: 'Villeurbanne', center: [4.88, 45.77] },
        ],
      })
    ).toEqual([
      {
        id: 'address.1',
        label: '12 Rue X, 69001 Lyon, France',
        lat: 45.76,
        lng: 4.83,
      },
      { id: 'place.2', label: 'Villeurbanne', lat: 45.77, lng: 4.88 },
    ])
  })

  it('drops malformed places and reads anything else as none', () => {
    expect(
      parseGeocodeResponse({
        features: [
          { id: 'a', place_name: 'Nowhere', center: [200, 45] },
          { id: 'b', place_name: 'Broken', center: ['4', 45] },
          { id: 'c', place_name: 'No centre' },
          null,
        ],
      })
    ).toEqual([])
    expect(parseGeocodeResponse(null)).toEqual([])
    expect(parseGeocodeResponse({ message: 'Not Authorized' })).toEqual([])
  })
})
