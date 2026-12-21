import { describe, expect, it } from 'vitest'

import {
  groupByPlace,
  parsePositions,
  pickupPlaceCount,
  unitsArePlaced,
} from '../positions'

const a = { lat: 47.07, lon: -1.25 }
const b = { lat: 47.08, lon: -1.24 }

describe('groupByPlace', () => {
  it('makes one place of the units at the same spot, counting them, in the order met', () => {
    expect(groupByPlace([a, b, a, { lat: 47.070001, lon: -1.250001 }])).toEqual(
      [
        { position: a, units: 3, label: null },
        { position: b, units: 1, label: null },
      ]
    )
  })

  it('names a place by the address a point gives, else its town', () => {
    expect(
      groupByPlace([
        a,
        { ...a, address: ' 6 rue des Mimosas ', city: 'Gétigné' },
        { ...b, address: '', city: 'Gétigné' },
      ]).map((place) => place.label)
    ).toEqual(['6 rue des Mimosas', 'Gétigné'])
  })
})

describe('parsePositions', () => {
  it('keeps the valid points, with what they name, and reads anything else as none', () => {
    expect(
      parsePositions(
        JSON.stringify([
          { ...a, address: '6 rue des Mimosas' },
          { lat: 91, lon: 0 },
          'nope',
        ])
      )
    ).toEqual([{ ...a, address: '6 rue des Mimosas' }])
    expect(parsePositions('{')).toEqual([])
    expect(parsePositions(undefined)).toEqual([])
  })

  it('reads a label that is not text as none', () => {
    expect(
      groupByPlace(
        parsePositions(JSON.stringify([{ ...a, address: 6, city: null }]))
      )[0].label
    ).toBe(null)
  })
})

describe('pickupPlaceCount', () => {
  it('counts the distinct places of a hit', () => {
    expect(pickupPlaceCount(JSON.stringify([a, a, b]))).toBe(2)
    expect(pickupPlaceCount(JSON.stringify([a, a]))).toBe(1)
    expect(pickupPlaceCount(null)).toBe(0)
    expect(pickupPlaceCount('nope')).toBe(0)
  })
})

describe('unitsArePlaced', () => {
  it('counts the units of a place only with one point per bookable unit', () => {
    expect(unitsArePlaced([a, a, b], 3)).toBe(true)
    // A unit without a position, or the points of unbookable units.
    expect(unitsArePlaced([a, b], 3)).toBe(false)
    // No count: the Postgres fallback.
    expect(unitsArePlaced([a, b], 0)).toBe(false)
  })
})
