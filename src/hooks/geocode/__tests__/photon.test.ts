import { describe, expect, it } from 'vitest'

import { DEFAULT_PHOTON_URL, geocodeUrl, parseGeocodeResponse } from '../photon'

describe('geocodeUrl', () => {
  it('asks Photon for the trimmed query with the options', () => {
    const url = new URL(
      geocodeUrl(' 12 rue de la Ré ', DEFAULT_PHOTON_URL, {
        limit: 5,
        language: 'fr-FR',
        proximity: { lat: 45.76, lng: 4.83 },
      })
    )

    expect(url.origin + url.pathname).toBe('https://photon.komoot.io/api/')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      q: '12 rue de la Ré',
      limit: '5',
      lang: 'fr',
      lat: '45.76',
      lon: '4.83',
    })
  })

  it('leaves the options out when not given', () => {
    const url = new URL(geocodeUrl('Lyon', DEFAULT_PHOTON_URL))

    expect([...url.searchParams.keys()]).toEqual(['q'])
  })

  it('leaves out a language Photon would refuse', () => {
    const url = new URL(
      geocodeUrl('Lyon', DEFAULT_PHOTON_URL, { language: 'es' })
    )

    expect(url.searchParams.has('lang')).toBe(false)
  })

  it('asks the instance it is given', () => {
    expect(geocodeUrl('Lyon', 'https://photon.example.org/api')).toBe(
      'https://photon.example.org/api?q=Lyon'
    )
  })
})

const feature = (
  properties: Record<string, unknown>,
  coordinates: unknown = [4.83, 45.76]
) => ({
  type: 'Feature',
  properties,
  geometry: { type: 'Point', coordinates },
})

describe('parseGeocodeResponse', () => {
  it('reads each place as a label and a position', () => {
    expect(
      parseGeocodeResponse({
        features: [
          feature({
            osm_type: 'N',
            osm_id: 1,
            housenumber: '12',
            street: 'Rue X',
            postcode: '69001',
            city: 'Lyon',
            country: 'France',
          }),
          feature(
            {
              osm_type: 'R',
              osm_id: 2,
              name: 'Villeurbanne',
              city: 'Villeurbanne',
              postcode: '69100',
              country: 'France',
            },
            [4.88, 45.77]
          ),
          feature({
            osm_type: 'W',
            osm_id: 3,
            name: 'Maison des associations',
            street: 'Rue Y',
            city: 'Lyon',
          }),
        ],
      })
    ).toEqual([
      {
        id: 'N1',
        label: '12 Rue X, 69001 Lyon, France',
        lat: 45.76,
        lng: 4.83,
        parts: {
          street: '12 Rue X',
          postcode: '69001',
          city: 'Lyon',
          country: 'France',
          countryCode: '',
        },
      },
      {
        id: 'R2',
        label: 'Villeurbanne, 69100 Villeurbanne, France',
        lat: 45.77,
        lng: 4.88,
        parts: {
          street: '',
          postcode: '69100',
          city: 'Villeurbanne',
          country: 'France',
          countryCode: '',
        },
      },
      {
        id: 'W3',
        label: 'Maison des associations, Rue Y, Lyon',
        lat: 45.76,
        lng: 4.83,
        parts: {
          street: 'Rue Y',
          postcode: '',
          city: 'Lyon',
          country: '',
          countryCode: '',
        },
      },
    ])
  })

  it('reads a street found as such (a way) as the street', () => {
    // Photon gives a street without numbers its name in `name`, with no `street`.
    const [place] = parseGeocodeResponse({
      features: [
        feature({
          osm_type: 'W',
          osm_key: 'highway',
          osm_value: 'residential',
          name: 'Traverse de l’Exemple',
          postcode: '12345',
          city: 'Exempleville',
          country: 'France',
          countrycode: 'FR',
        }),
      ],
    })

    expect(place.label).toBe(
      'Traverse de l’Exemple, 12345 Exempleville, France'
    )
    expect(place.parts?.street).toBe('Traverse de l’Exemple')
  })

  it('does not read the name of a shop or a bus stop as a street', () => {
    const [shop, stop] = parseGeocodeResponse({
      features: [
        feature({ osm_key: 'shop', name: 'Boulangerie', city: 'Lyon' }),
        feature({
          osm_type: 'N',
          osm_key: 'highway',
          osm_value: 'bus_stop',
          name: 'Mairie',
          city: 'Lyon',
        }),
      ],
    })

    expect(shop.parts?.street).toBe('')
    expect(stop.parts?.street).toBe('')
  })

  it('says a town once when it is its own name', () => {
    const [place] = parseGeocodeResponse({
      features: [feature({ name: 'Lyon', city: 'Lyon', country: 'France' })],
    })

    expect(place.label).toBe('Lyon, France')
    expect(place.parts?.city).toBe('Lyon')
    // Without an OpenStreetMap id, its position stands for it.
    expect(place.id).toBe('45.76,4.83')
  })

  it('drops malformed places and reads anything else as none', () => {
    expect(
      parseGeocodeResponse({
        features: [
          feature({ name: 'Nowhere' }, [200, 45]),
          feature({ name: 'Broken' }, ['4', 45]),
          { type: 'Feature', properties: { name: 'No geometry' } },
          null,
        ],
      })
    ).toEqual([])
    expect(parseGeocodeResponse(null)).toEqual([])
    expect(parseGeocodeResponse({ message: 'Too Many Requests' })).toEqual([])
  })
})
