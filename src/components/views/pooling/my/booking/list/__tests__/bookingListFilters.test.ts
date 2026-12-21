import { describe, expect, it } from 'vitest'

import {
  groupSuggestions,
  highlightParts,
  periodBounds,
  withPeriod,
} from '../bookingListFilters'
import { viewFilters } from '../bookingListViews'

const NOW = new Date(2026, 10, 20, 15, 30)

describe('periodBounds', () => {
  it('sends local date bounds to the occurrence-aware period filter', () => {
    expect(periodBounds('today', NOW)).toEqual({
      periodStart: '2026-11-20',
      periodEnd: '2026-11-20',
    })
    expect(periodBounds('week', NOW)).toEqual({
      periodStart: '2026-11-20',
      periodEnd: '2026-11-26',
    })
    expect(periodBounds('past', NOW)).toEqual({
      periodStart: '1970-01-01',
      periodEnd: '2026-11-19',
    })
    expect(periodBounds('any', NOW)).toEqual({})
  })
})

describe('withPeriod', () => {
  it('attaches periodStart and periodEnd to the view filters', () => {
    const upcomingThisWeek = withPeriod(
      viewFilters('upcoming', NOW),
      'week',
      NOW
    )

    expect(upcomingThisWeek).toMatchObject({
      view: 'upcoming',
      periodStart: '2026-11-20',
      periodEnd: '2026-11-26',
    })
  })

  it('leaves a view alone for any date', () => {
    const allAny = withPeriod(viewFilters('all', NOW), 'any', NOW)
    expect(allAny.periodStart).toBeUndefined()
    expect(allAny.periodEnd).toBeUndefined()
  })
})

describe('groupSuggestions', () => {
  const data = {
    materialBookings: {
      edges: [
        {
          node: {
            id: '/material_bookings/1',
            status: 'pending',
            startDate: '2026-11-21T00:00:00Z',
            endDate: '2026-11-22T00:00:00Z',
            material: { id: 'm', slug: 'perceuse', name: 'Perceuse' },
            user: { id: 'u', slug: 'nathalie', fullname: 'Nathalie Simon' },
            circle: null,
          },
        },
        {
          node: {
            id: '/material_bookings/2',
            status: 'confirmed',
            startDate: '2026-11-25T00:00:00Z',
            endDate: '2026-11-26T00:00:00Z',
            material: { id: 'm', slug: 'perceuse', name: 'Perceuse' },
            user: { id: 'u2', slug: 'alain', fullname: 'Alain Laurent' },
            circle: { id: 'c', slug: 'getigne', name: 'Gétigné Collectif' },
          },
        },
      ],
    },
  } as never

  it('groups the matching bookings by material, person and community, once each', () => {
    const groups = groupSuggestions(data, 'owner')

    expect(groups.materials).toEqual([
      { kind: 'material', slug: 'perceuse', label: 'Perceuse' },
    ])
    expect(groups.people.map((p) => p.label)).toEqual([
      'Nathalie Simon',
      'Alain Laurent',
    ])
    expect(groups.circles.map((c) => c.slug)).toEqual(['getigne'])
    expect(groups.bookings).toHaveLength(2)
  })

  it('tells how many matching bookings involve each pick, and who a person borrows for', () => {
    const { details } = groupSuggestions(data, 'owner')

    expect(details['material-perceuse'].count).toBe(2)
    expect(details['person-nathalie']).toEqual({
      image: undefined,
      sub: undefined,
      count: 1,
    })
    expect(details['person-alain'].sub).toBe('Gétigné Collectif')
    expect(details['circle-getigne'].count).toBe(1)
  })

  it('suggests no people to a borrower', () => {
    expect(groupSuggestions(data, 'applicant').people).toEqual([])
  })
})

describe('highlightParts', () => {
  it('sets off the match whatever the case and the accents', () => {
    expect(highlightParts('Gétigné Collectif', 'getigne')).toEqual([
      { text: 'Gétigné', hit: true },
      { text: ' Collectif', hit: false },
    ])
    expect(highlightParts('Daniel G.', 'DAN')).toEqual([
      { text: 'Dan', hit: true },
      { text: 'iel G.', hit: false },
    ])
  })

  it('sets off every word, and leaves a label without match whole', () => {
    expect(
      highlightParts('Leny Bernard', 'ber len')
        .filter((p) => p.hit)
        .map((p) => p.text)
    ).toEqual(['Len', 'Ber'])
    expect(highlightParts('Perceuse', 'zzz')).toEqual([
      { text: 'Perceuse', hit: false },
    ])
    expect(highlightParts('Perceuse', '  ')).toEqual([
      { text: 'Perceuse', hit: false },
    ])
  })
})
