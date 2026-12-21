import { describe, expect, it } from 'vitest'

import {
  AVAILABILITY_BATCH_MAX,
  availabilityBatchVariables,
  type AvailabilityIndex,
  type AvailabilityItem,
  coveragePill,
  isAskablePeriod,
  isPeriodTooLong,
  NO_AVAILABILITY,
  orderByCoverage,
  parseAvailabilityItems,
  resultCoverage,
} from '../availabilityBatch'

const t = (key: string, options?: Record<string, unknown>) =>
  options ? `${key}:${JSON.stringify(options)}` : key

const item = (
  materialId: string,
  status: AvailabilityItem['status'],
  availableQuantity: number | null = null,
  capacity = 40
): AvailabilityItem => ({ materialId, availableQuantity, capacity, status })

const indexOf = (
  items: AvailabilityItem[],
  overrides: Partial<AvailabilityIndex> = {}
): AvailabilityIndex => ({
  active: true,
  pending: false,
  quantity: 40,
  byId: new Map(items.map((entry) => [entry.materialId, entry])),
  ...overrides,
})

describe('availabilityBatchVariables', () => {
  const ids = ['/materials/a', '/materials/b']

  it('asks nothing without a start date', () => {
    expect(
      availabilityBatchVariables(ids, { from: null, to: '2026-06-15', qty: 4 })
    ).toBeNull()
  })

  it('sends the ids, the period and the quantity', () => {
    expect(
      availabilityBatchVariables(ids, {
        from: '2026-06-14',
        to: '2026-06-15',
        qty: 40,
      })
    ).toEqual({
      materialIds: ids,
      startDate: '2026-06-14',
      endDate: '2026-06-15',
      quantity: 40,
    })
  })

  it('reads a lone start date as one day and no quantity as one unit', () => {
    expect(
      availabilityBatchVariables(ids, {
        from: '2026-06-14',
        to: null,
        qty: null,
      })
    ).toMatchObject({ endDate: '2026-06-14', quantity: 1 })
  })

  it('asks nothing for a period the API would refuse', () => {
    expect(
      availabilityBatchVariables(ids, {
        from: '2026-06-15',
        to: '2026-06-14',
        qty: null,
      })
    ).toBeNull()
    expect(
      availabilityBatchVariables(ids, {
        from: '2026-01-01',
        to: '2027-01-02',
        qty: null,
      })
    ).toBeNull()
    // A full leap year is accepted.
    expect(
      availabilityBatchVariables(ids, {
        from: '2028-01-01',
        to: '2028-12-31',
        qty: null,
      })
    ).not.toBeNull()
  })

  it('sends each id once, at most 50, and nothing for an empty page', () => {
    const many = Array.from({ length: 60 }, (_, index) => `/materials/${index}`)
    const variables = availabilityBatchVariables([...many, many[0]], {
      from: '2026-06-14',
      to: null,
      qty: null,
    })

    expect(variables?.materialIds).toHaveLength(AVAILABILITY_BATCH_MAX)
    expect(
      availabilityBatchVariables([], { from: '2026-06-14', to: null, qty: 2 })
    ).toBeNull()
  })
})

describe('isAskablePeriod', () => {
  it('needs a start and a period of 1 to 366 days', () => {
    expect(isAskablePeriod({ from: '2026-06-14', to: null })).toBe(true)
    expect(isAskablePeriod({ from: null, to: '2026-06-14' })).toBe(false)
    expect(isAskablePeriod({ from: '2026-06-15', to: '2026-06-14' })).toBe(
      false
    )
    expect(isAskablePeriod({ from: '2026-06-01', to: '2027-06-01' })).toBe(true)
    expect(isAskablePeriod({ from: '2026-06-01', to: '2027-06-02' })).toBe(
      false
    )
  })
})

describe('isPeriodTooLong', () => {
  it('tells a period over 366 days, nothing else', () => {
    expect(isPeriodTooLong({ from: '2026-06-01', to: '2027-12-01' })).toBe(true)
    expect(isPeriodTooLong({ from: '2026-06-01', to: '2027-06-01' })).toBe(
      false
    )
    expect(isPeriodTooLong({ from: '2026-06-15', to: '2026-06-14' })).toBe(
      false
    )
    expect(isPeriodTooLong({ from: null, to: '2027-12-01' })).toBe(false)
  })
})

describe('parseAvailabilityItems', () => {
  it('indexes the items by the id sent', () => {
    const items = parseAvailabilityItems(
      JSON.stringify([
        {
          materialId: '/materials/a',
          availableQuantity: 2,
          capacity: 5,
          status: 'partial',
        },
        {
          materialId: '/materials/b',
          availableQuantity: null,
          capacity: 1,
          status: 'unknown',
        },
      ])
    )

    expect(items.get('/materials/a')).toEqual(
      item('/materials/a', 'partial', 2, 5)
    )
    expect(items.get('/materials/b')?.status).toBe('unknown')
  })

  it('drops malformed entries and reads garbage as nothing', () => {
    const items = parseAvailabilityItems(
      JSON.stringify([
        { materialId: 'x', availableQuantity: 1, capacity: 1, status: 'maybe' },
        {
          materialId: 'y',
          availableQuantity: -1,
          capacity: 1,
          status: 'covers',
        },
        null,
        {
          materialId: 'z',
          availableQuantity: 3,
          capacity: 3,
          status: 'covers',
        },
      ])
    )

    expect([...items.keys()]).toEqual(['z'])
    expect(parseAvailabilityItems('{not json').size).toBe(0)
    expect(parseAvailabilityItems('{"a":1}').size).toBe(0)
    expect(parseAvailabilityItems(undefined).size).toBe(0)
  })
})

describe('coveragePill', () => {
  it('is green with the free units when it covers', () => {
    expect(coveragePill(item('a', 'covers', 40), 40, t)).toEqual({
      status: 'covers',
      tone: 'success',
      label: 'pooling.search.v2.result.coverage.covers:{"count":40}',
      short: '40',
    })
  })

  it('says "available" alone for a single unit, with no count on its pin', () => {
    expect(coveragePill(item('a', 'covers', 1, 1), 1, t)).toEqual({
      status: 'covers',
      tone: 'success',
      label: 'pooling.search.v2.result.coverage.single',
      short: null,
    })
  })

  it('keeps "N of Q" for a single unit when more are looked for', () => {
    expect(coveragePill(item('a', 'partial', 1, 1), 3, t)).toMatchObject({
      label:
        'pooling.search.v2.result.coverage.partial:{"count":1,"quantity":3}',
      short: '1/3',
    })
    expect(coveragePill(item('a', 'unavailable', 0, 1), 1, t)).toMatchObject({
      label: 'pooling.search.v2.result.coverage.unavailable',
    })
  })

  it('is yellow with the free units out of the need when partial', () => {
    expect(coveragePill(item('a', 'partial', 16), 40, t)).toEqual({
      status: 'partial',
      tone: 'warning',
      label:
        'pooling.search.v2.result.coverage.partial:{"count":16,"quantity":40}',
      short: '16/40',
    })
  })

  it('is red when nothing is free', () => {
    expect(coveragePill(item('a', 'unavailable', 0), 40, t)).toMatchObject({
      tone: 'danger',
      label: 'pooling.search.v2.result.coverage.unavailable',
      short: '0',
    })
  })

  it('is grey when the answer left the material out', () => {
    expect(coveragePill(undefined, 40, t)).toEqual({
      status: 'unknown',
      tone: 'muted',
      label: 'pooling.search.v2.result.coverage.unknown',
      short: null,
    })
  })
})

describe('resultCoverage', () => {
  it('says nothing without dates or while the answer is on its way', () => {
    expect(resultCoverage(NO_AVAILABILITY, 'a', t)).toBeNull()
    expect(
      resultCoverage(
        indexOf([item('a', 'covers', 4)], { pending: true }),
        'a',
        t
      )
    ).toBeNull()
  })

  it('reads an absent result as unknown', () => {
    expect(resultCoverage(indexOf([]), 'a', t)?.status).toBe('unknown')
  })
})

describe('orderByCoverage', () => {
  const materials = ['a', 'b', 'c', 'd'].map((id) => ({ id }))

  it('puts the results that cover first, then the partial ones, in API order', () => {
    const index = indexOf([
      item('a', 'unavailable', 0),
      item('b', 'partial', 3),
      item('c', 'covers', 40),
      item('d', 'covers', 50),
    ])

    expect(orderByCoverage(materials, index).map(({ id }) => id)).toEqual([
      'c',
      'd',
      'b',
      'a',
    ])
  })

  it('keeps the page as it is without dates, while loading or when nothing moves', () => {
    expect(orderByCoverage(materials, NO_AVAILABILITY)).toBe(materials)
    expect(
      orderByCoverage(
        materials,
        indexOf([item('d', 'covers', 4)], { pending: true })
      )
    ).toBe(materials)
    expect(orderByCoverage(materials, indexOf([item('a', 'covers', 40)]))).toBe(
      materials
    )
  })
})
