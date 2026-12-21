import { describe, expect, it } from 'vitest'

import { circleSeats } from '../circleSeats'

describe('circleSeats', () => {
  it('keeps the communities that have a position', () => {
    expect(
      circleSeats([
        {
          id: '1',
          slug: 'lvc',
          name: 'LVC',
          latitude: '45.76',
          longitude: '4.84',
        },
        { id: '2', name: 'QCR', latitude: null, longitude: '4.8' },
        { id: '3', name: 'Bad', latitude: 'abc', longitude: '4.8' },
        null,
      ])
    ).toEqual([
      {
        id: '1',
        slug: 'lvc',
        name: 'LVC',
        lat: 45.76,
        lng: 4.84,
        logoUrl: null,
      },
    ])
  })

  it('carries the logo of a community that has one', () => {
    expect(
      circleSeats([
        {
          id: '1',
          slug: 'lvc',
          name: 'LVC',
          latitude: '45.76',
          longitude: '4.84',
          logo: { contentUrl: 'https://cdn.test/lvc.png' },
        },
        {
          id: '2',
          slug: 'qcr',
          name: 'QCR',
          latitude: '45.77',
          longitude: '4.83',
          logo: { contentUrl: null },
        },
      ]).map((seat) => seat.logoUrl)
    ).toEqual(['https://cdn.test/lvc.png', null])
  })
})
