import { describe, expect, it } from 'vitest'

import type { SearchMaterialsV2QueryVariables } from '@/graphql/api/generated'

import {
  needsStock,
  parseStockCombination,
  stockCombinationVariables,
  stockNeedKind,
  withoutLines,
} from '../stockCombination'
import {
  combinationJson,
  insufficientJson,
  singlesJson,
  tourJson,
} from './stockFixtures'

describe('parseStockCombination', () => {
  it('reads the answer of the API', () => {
    const combination = parseStockCombination(combinationJson())

    expect(combination).toMatchObject({
      needed: 40,
      covered: true,
      missing: 0,
      pickups: 3,
      maxDistanceKm: 5.8,
      totalDailyCents: 120,
      computedOn: { candidates: 3, from: '2026-06-14', to: '2026-06-14' },
    })
    expect(combination?.lines.map((line) => line.take)).toEqual([12, 24, 4])
    expect(combination?.lines[2]).toMatchObject({
      unitDailyCents: 30,
      isFree: false,
      lender: { label: 'MJC Monplaisir', kind: 'circle' },
    })
  })

  it('reads nothing from an empty or unreadable answer', () => {
    expect(parseStockCombination(null)).toBeNull()
    expect(parseStockCombination('')).toBeNull()
    expect(parseStockCombination('{nope')).toBeNull()
    expect(parseStockCombination('[]')).toBeNull()
    expect(parseStockCombination('{"needed":0}')).toBeNull()
  })

  it('drops malformed lines and keeps a missing price as unknown', () => {
    const combination = parseStockCombination(
      JSON.stringify({
        needed: 10,
        covered: false,
        missing: 6,
        singles: [{ materialId: 'x' }],
        lines: [
          { materialId: 'a', slug: 'a', name: 'A', take: 4, availableQty: 4 },
          { materialId: 'b', slug: 'b', name: 'B', take: 0, availableQty: 0 },
          'nope',
        ],
        totalDailyCents: 'free',
        computedOn: {},
      })
    )

    expect(combination?.singles).toEqual([])
    expect(combination?.lines).toEqual([
      {
        materialId: 'a',
        slug: 'a',
        name: 'A',
        take: 4,
        availableQty: 4,
        distanceKm: null,
        lender: { label: null, kind: 'unknown' },
        unitDailyCents: null,
        isFree: false,
      },
    ])
    expect(combination?.pickups).toBe(1)
    expect(combination?.totalDailyCents).toBeNull()
    expect(combination?.computedOn).toEqual({
      candidates: 0,
      from: null,
      to: null,
    })
  })

  it('reads the loop and the single pickup offered beside the combination', () => {
    const combination = parseStockCombination(tourJson())!

    expect(combination.tourKm).toBe(21.3)
    // The lines keep the order of the loop.
    expect(combination.lines.map((line) => line.slug)).toEqual([
      'table-pliante',
      'table-bois',
    ])
    expect(combination.alternative).toEqual({
      materialId: 'm-9',
      slug: 'table-lointaine',
      name: 'Lot de tables',
      take: 2,
      availableQty: 2,
      distanceKm: 118,
      lender: { label: 'Ville de Mâcon', kind: 'circle' },
      unitDailyCents: 0,
      isFree: true,
      tourKm: 236,
    })
  })

  it('reads an answer without loop nor alternative as before', () => {
    const combination = parseStockCombination(combinationJson())!

    expect(combination.tourKm).toBeNull()
    expect(combination.alternative).toBeNull()
    expect(
      parseStockCombination(tourJson({ alternative: { slug: 'x' } }))
        ?.alternative
    ).toBeNull()
  })

  it('never reads as covered while units are missing', () => {
    expect(
      parseStockCombination(combinationJson({ covered: true, missing: 3 }))
        ?.covered
    ).toBe(false)
  })
})

describe('stockNeedKind', () => {
  it('is green when a single pickup is kept', () => {
    expect(stockNeedKind(parseStockCombination(singlesJson()))).toBe('single')
    expect(
      stockNeedKind(
        parseStockCombination(
          tourJson({ singles: [], lines: [JSON.parse(tourJson()).alternative] })
        )
      )
    ).toBe('single')
  })

  it('is yellow when several pickups beat the lender who has every unit alone', () => {
    expect(stockNeedKind(parseStockCombination(tourJson()))).toBe('combined')
  })

  it('is yellow when the nearest lenders together have them', () => {
    expect(stockNeedKind(parseStockCombination(combinationJson()))).toBe(
      'combined'
    )
  })

  it('is red when even together they fall short', () => {
    expect(stockNeedKind(parseStockCombination(insufficientJson()))).toBe(
      'insufficient'
    )
  })

  it('is red when no lender has any unit available', () => {
    const none = combinationJson({
      covered: false,
      missing: 40,
      lines: [],
      pickups: 0,
      totalDailyCents: null,
    })

    expect(stockNeedKind(parseStockCombination(none))).toBe('insufficient')
  })

  it('says nothing without any candidate (anonymous viewer) or without answer', () => {
    const anonymous = JSON.stringify({
      needed: 40,
      covered: false,
      missing: 40,
      singles: [],
      lines: [],
      pickups: 0,
      maxDistanceKm: null,
      totalDailyCents: null,
      computedOn: { candidates: 0, from: null, to: null },
    })

    expect(stockNeedKind(parseStockCombination(anonymous))).toBeNull()
    expect(stockNeedKind(null)).toBeNull()
  })
})

describe('stockCombinationVariables', () => {
  const search: SearchMaterialsV2QueryVariables = {
    searchTerms: 'chaise',
    first: 24,
    after: 'MjM=',
    sort: 'distance',
    excludeMine: true,
    circleSlugs: ['lvc'],
    categoryIds: ['/material_categories/12'],
    freeOnly: true,
    aroundCircleSlug: 'lvc',
    radiusKm: 12,
  }

  it('asks nothing for one unit', () => {
    expect(needsStock(null)).toBe(false)
    expect(needsStock(1)).toBe(false)
    expect(
      stockCombinationVariables(search, { from: null, to: null, qty: null })
    ).toBeNull()
    expect(
      stockCombinationVariables(search, { from: null, to: null, qty: 1 })
    ).toBeNull()
  })

  it('needs words to search: no combination of unrelated materials', () => {
    const qty = { from: null, to: null, qty: 4 }

    expect(
      stockCombinationVariables({ ...search, searchTerms: '' }, qty)
    ).toBeNull()
    expect(
      stockCombinationVariables({ ...search, searchTerms: '  ' }, qty)
    ).toBeNull()
  })

  it('takes the criteria of the search, not its page nor its sort, and the quantity', () => {
    expect(
      stockCombinationVariables(search, { from: null, to: null, qty: 40 })
    ).toEqual({
      searchTerms: 'chaise',
      excludeMine: true,
      circleSlugs: ['lvc'],
      categoryIds: ['/material_categories/12'],
      freeOnly: true,
      aroundCircleSlug: 'lvc',
      radiusKm: 12,
      quantity: 40,
    })
  })

  it('adds the dates, the end being the start by default', () => {
    expect(
      stockCombinationVariables(search, {
        from: '2026-06-14',
        to: null,
        qty: 40,
      })
    ).toMatchObject({ startDate: '2026-06-14', endDate: '2026-06-14' })
    expect(
      stockCombinationVariables(search, {
        from: '2026-06-14',
        to: '2026-06-15',
        qty: 40,
      })
    ).toMatchObject({ startDate: '2026-06-14', endDate: '2026-06-15' })
  })

  it('leaves out dates the API would refuse', () => {
    const variables = stockCombinationVariables(search, {
      from: '2026-06-14',
      to: '2026-06-01',
      qty: 40,
    })

    expect(variables).not.toHaveProperty('startDate')
    expect(variables).not.toHaveProperty('endDate')
  })
})

describe('withoutLines', () => {
  const combination = parseStockCombination(combinationJson())!

  it('is the combination itself when nothing is left out', () => {
    expect(withoutLines(combination, new Set())).toBe(combination)
  })

  it('counts units, pickups, farthest distance and daily total again', () => {
    const kept = withoutLines(combination, new Set(['m-3']))

    expect(kept.lines.map((line) => line.materialId)).toEqual(['m-1', 'm-2'])
    expect(kept).toMatchObject({
      pickups: 2,
      covered: false,
      missing: 4,
      maxDistanceKm: 3.2,
      totalDailyCents: 0,
    })
    // The API's figures and the period stay.
    expect(kept.needed).toBe(40)
    expect(kept.computedOn).toEqual(combination.computedOn)
  })

  it('drops the loop the API measured once a line is left out, keeps the alternative', () => {
    const tour = parseStockCombination(tourJson())!
    const kept = withoutLines(tour, new Set(['m-8']))

    expect(kept.tourKm).toBeNull()
    expect(kept.maxDistanceKm).toBe(10)
    expect(kept.alternative).toBe(tour.alternative)
  })

  it('still covers the need when the lines kept gather it', () => {
    const more = JSON.parse(combinationJson())
    more.lines[2].take = 16
    more.lines[2].availableQty = 16
    const kept = withoutLines(
      parseStockCombination(JSON.stringify(more))!,
      new Set(['m-1'])
    )

    expect(kept).toMatchObject({ pickups: 2, covered: true, missing: 0 })
  })

  it('has no daily total when a line kept is not priced by day, none at all without line', () => {
    const insufficient = parseStockCombination(insufficientJson())!

    expect(withoutLines(insufficient, new Set(['m-1'])).totalDailyCents).toBe(
      null
    )
    expect(
      withoutLines(combination, new Set(['m-1', 'm-2', 'm-3']))
    ).toMatchObject({
      pickups: 0,
      covered: false,
      missing: 40,
      maxDistanceKm: null,
      totalDailyCents: null,
    })
  })
})
