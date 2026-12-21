import { describe, expect, it } from 'vitest'

import type { CircleSeat } from '@/components/molecules/Map/seats/circleSeats'

import { pinPlace, seatCardInfos, spreadPlaces } from '../hoverCardData'

const seat = (slug: string | null, name = 'Repair café'): CircleSeat => ({
  id: `id-${slug}`,
  slug,
  name,
  lng: 0,
  lat: 0,
  logoUrl: null,
})

describe('seatCardInfos', () => {
  it('counts the results a community owns or lends through, and reads its town from them', () => {
    const cards = seatCardInfos(
      [seat('repair'), seat('garden', 'Jardin')],
      [
        {
          slug: 'a',
          mainOwnershipCircle: { slug: 'repair', city: ' Nantes ' },
        },
        { slug: 'b', accessCircleSlug: 'repair', mainOwnershipCircle: null },
        { slug: 'c', mainOwnershipCircle: { slug: 'other', city: 'Paris' } },
      ]
    )

    expect(cards.get('repair')).toEqual({
      slug: 'repair',
      name: 'Repair café',
      logoUrl: null,
      city: 'Nantes',
      resultCount: 2,
    })
    expect(cards.get('garden')).toMatchObject({ city: null, resultCount: 0 })
  })

  it('leaves out the seats that cannot be picked', () => {
    expect(seatCardInfos([seat(null)], []).size).toBe(0)
  })
})

describe('pinPlace', () => {
  const spread = spreadPlaces(
    JSON.stringify([
      { lat: 47, lon: -1.5, address: '6 rue des Mimosas' },
      { lat: 47, lon: -1.5 },
      { lat: 48, lon: 2.3, city: 'Paris' },
    ])
  )

  it('names the pickup place of a pin of a spread material', () => {
    expect(spread).toHaveLength(2)
    expect(pinPlace({ places: spread }, 'chair:1')).toEqual({
      index: 2,
      total: 2,
      label: 'Paris',
    })
  })

  it('tells nothing of a material kept in one place', () => {
    const single = spreadPlaces(JSON.stringify([{ lat: 47, lon: -1.5 }]))

    expect(single).toEqual([])
    expect(pinPlace({ places: single }, 'chair:0')).toBeNull()
    expect(pinPlace({ places: spread }, undefined)).toBeNull()
  })
})
