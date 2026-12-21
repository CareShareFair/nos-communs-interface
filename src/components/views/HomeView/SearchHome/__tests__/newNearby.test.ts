import { describe, expect, it } from 'vitest'

import { loadSearchParams } from '@/components/views/pooling/Search/v2/searchParams'

import {
  hasPosition,
  nearbyOrigin,
  newestPreviewUrl,
  newNearbyPreviewUrl,
  newNearbySearchUrl,
  toNewNearbyVariables,
} from '../newNearby'

const seats = new Set(['lvc', 'qcr'])

describe('nearbyOrigin', () => {
  it('measures from the seat of the circle searched for', () => {
    expect(
      nearbyOrigin({ forWho: 'lvc', seatSlugs: seats, hasMyPosition: true })
    ).toEqual({ kind: 'circle', slug: 'lvc' })
  })

  it('measures from my position when searching for myself', () => {
    expect(
      nearbyOrigin({ forWho: 'me', seatSlugs: seats, hasMyPosition: true })
    ).toEqual({ kind: 'me' })
  })

  it('falls back to my position when the circle searched for has no seat', () => {
    expect(
      nearbyOrigin({ forWho: 'mjc', seatSlugs: seats, hasMyPosition: true })
    ).toEqual({ kind: 'me' })
  })

  it('knows no origin without a seat nor a position of mine', () => {
    expect(
      nearbyOrigin({ forWho: 'me', seatSlugs: seats, hasMyPosition: false })
    ).toBeNull()
    expect(
      nearbyOrigin({ forWho: 'mjc', seatSlugs: seats, hasMyPosition: false })
    ).toBeNull()
  })
})

describe('hasPosition', () => {
  it('needs both coordinates', () => {
    expect(hasPosition({ latitude: 45.76, longitude: 4.83 })).toBe(true)
    expect(hasPosition({ latitude: 0, longitude: 0 })).toBe(true)
    expect(hasPosition({ latitude: 45.76, longitude: null })).toBe(false)
    expect(hasPosition({})).toBe(false)
    expect(hasPosition(null)).toBe(false)
  })
})

describe('search urls', () => {
  it('opens the newest of the month within 30 km of my position', () => {
    const url = newNearbySearchUrl({ kind: 'me' })

    expect(url).toBe('/pooling?radius=30&around=me&new=1&sort=newest')
    expect(
      loadSearchParams(new URLSearchParams(url.split('?')[1]))
    ).toMatchObject({
      sort: 'newest',
      new: true,
      around: 'me',
      radius: 30,
    })
  })

  it('opens it around the seat of a circle', () => {
    const url = newNearbySearchUrl({ kind: 'circle', slug: 'lvc' })

    expect(
      loadSearchParams(new URLSearchParams(url.split('?')[1]))
    ).toMatchObject({ around: 'c:lvc', radius: 30, sort: 'newest', new: true })
  })

  it('previews a material over that very search', () => {
    const url = newNearbyPreviewUrl({ kind: 'me' }, 'chaise-coque')

    expect(url.startsWith('/pooling?')).toBe(true)
    expect(
      loadSearchParams(new URLSearchParams(url.split('?')[1]))
    ).toMatchObject({
      preview: 'chaise-coque',
      around: 'me',
      radius: 30,
      sort: 'newest',
      new: true,
    })
  })
})

describe('toNewNearbyVariables', () => {
  const now = new Date('2026-10-19T08:00:00Z')

  it('asks the 8 newest of the last 30 days within 30 km of me', () => {
    expect(toNewNearbyVariables({ kind: 'me' }, now)).toEqual({
      sort: 'newest',
      radiusKm: 30,
      publishedSince: '2026-09-19',
      first: 8,
      excludeMine: true,
      center: 'me',
    })
  })

  it('centres on the seat of a circle by its slug', () => {
    const variables = toNewNearbyVariables({ kind: 'circle', slug: 'lvc' }, now)

    expect(variables.aroundCircleSlug).toBe('lvc')
    expect(variables).not.toHaveProperty('center')
  })
})

describe('newestPreviewUrl', () => {
  it('previews a material over the newest of my communities', () => {
    const url = newestPreviewUrl('chaise-coque')

    expect(
      loadSearchParams(new URLSearchParams(url.split('?')[1]))
    ).toMatchObject({ preview: 'chaise-coque', sort: 'newest', new: false })
  })
})
