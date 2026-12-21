import { describe, expect, it } from 'vitest'

import type { CircleSeat } from '../circleSeats'
import { groupSeats, joinNames } from '../seatGroups'
import { seatGroupLabel } from '../seatLayers'

const seat = (
  id: string,
  name: string,
  lng: number,
  lat: number
): CircleSeat => ({ id, slug: id, name, lng, lat, logoUrl: null })

/** A flat projection: a degree is 100 px (a city at a regional zoom). */
const project = (lng: number, lat: number) => ({ x: lng * 100, y: -lat * 100 })

describe('groupSeats', () => {
  it('keeps seats apart on the map apart', () => {
    const groups = groupSeats(
      [seat('a', 'Amicale', 4.84, 45.76), seat('b', 'Bibli', 4.0, 45.0)],
      project
    )

    expect(groups.map((group) => group.key)).toEqual(['a', 'b'])
    expect(groups.map((group) => group.seats.length)).toEqual([1, 1])
  })

  it('groups the seats domiciled at one address under the first name', () => {
    const groups = groupSeats(
      [
        seat('mda', 'Maison des associations', 4.84, 45.76),
        seat('cdf', 'Comité des fêtes', 4.84, 45.76),
        seat('b', 'Bibli', 4.0, 45.0),
      ],
      project
    )

    expect(groups).toEqual([
      expect.objectContaining({
        key: 'b',
        lng: 4.0,
        lat: 45.0,
      }),
      expect.objectContaining({
        key: 'cdf|mda',
        lng: 4.84,
        lat: 45.76,
        seats: [
          expect.objectContaining({ id: 'cdf' }),
          expect.objectContaining({ id: 'mda' }),
        ],
      }),
    ])
  })

  it('groups seats whose avatars would touch at the current zoom, not beyond', () => {
    // 0.3° apart: 30 px at this zoom, 28 px avatars touching (and the badge of a group
    // overhanging its neighbour); 300 px when zoomed in.
    const seats = [seat('a', 'A', 4.0, 45.0), seat('b', 'B', 4.3, 45.0)]

    expect(groupSeats(seats, project).map((group) => group.key)).toEqual([
      'a|b',
    ])
    expect(
      groupSeats(seats, (lng, lat) => ({ x: lng * 1000, y: -lat * 1000 })).map(
        (group) => group.key
      )
    ).toEqual(['a', 'b'])
    expect(groupSeats(seats, project, 20).map((group) => group.key)).toEqual([
      'a',
      'b',
    ])
  })

  it('gives the same groups whatever the order of the seats', () => {
    const seats = [
      seat('a', 'A', 4.0, 45.0),
      seat('b', 'B', 4.2, 45.0),
      seat('c', 'C', 4.4, 45.0),
    ]

    expect(groupSeats([...seats].reverse(), project)).toEqual(
      groupSeats(seats, project)
    )
    // C is 20 px from B but 40 px from A, the anchor of B's group: it stands alone.
    expect(groupSeats(seats, project).map((group) => group.key)).toEqual([
      'a|b',
      'c',
    ])
  })
})

describe('seatGroupLabel', () => {
  it('names a lone seat, and counts the others behind the first of a group', () => {
    const [b, group] = groupSeats(
      [
        seat('mda', 'Maison des associations', 4.84, 45.76),
        seat('cdf', 'Comité des fêtes', 4.84, 45.76),
        seat('b', 'Bibli', 4.0, 45.0),
      ],
      project
    )

    expect(seatGroupLabel(b)).toBe('Bibli')
    expect(seatGroupLabel(group)).toBe('Comité des fêtes +1')
  })
})

describe('joinNames', () => {
  it('lists the names in the language of the page', () => {
    expect(joinNames(['A', 'B', 'C'], 'fr')).toBe('A, B et C')
    expect(joinNames(['A', 'B'], 'en')).toBe('A and B')
    expect(joinNames(['A', 'B'], 'not a locale')).toBe('A, B')
  })
})
