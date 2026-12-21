import { describe, expect, it } from 'vitest'

import {
  parseSearchTrendCategories,
  parseSearchTrends,
  searchTrendCategoryUrl,
  searchTrendsView,
  searchTrendTermUrl,
  trendBarPercent,
} from '../searchTrends'

const trends = (overrides: Record<string, unknown> = {}) => ({
  __typename: 'SavedSearchTrends' as const,
  id: 'saved-search-trends:circle:uuid:90:10',
  trendsJson: '[]',
  categoriesJson: '[]',
  totalSearches: 20,
  distinctMembers: 10,
  othersSearches: 5,
  minMembers: 3,
  roundedTo: 5,
  ...overrides,
})

describe('parseSearchTrends', () => {
  it('keeps only the term and the counts of well-formed entries', () => {
    expect(
      parseSearchTrends(
        JSON.stringify([
          { term: 'perceuse', searches: 10, members: 5, userId: '/users/1' },
          { term: '', searches: 5, members: 5 },
          { term: 'scie', searches: 'many', members: 5 },
          { searches: 5, members: 5 },
          'tondeuse',
        ])
      )
    ).toEqual([{ term: 'perceuse', searches: 10, members: 5 }])
  })

  it('reads nothing from a malformed or empty payload', () => {
    expect(parseSearchTrends('not json')).toEqual([])
    expect(parseSearchTrends('{"term":"a"}')).toEqual([])
    expect(parseSearchTrends(null)).toEqual([])
  })
})

describe('parseSearchTrendCategories', () => {
  it('keeps only the category and the counts of well-formed entries', () => {
    expect(
      parseSearchTrendCategories(
        JSON.stringify([
          {
            categoryId: 'c1',
            slug: 'outillage',
            label: 'Outillage',
            searches: 15,
            members: 10,
            name: 'Alice',
          },
          {
            categoryId: 'c2',
            slug: '',
            label: 'Vide',
            searches: 5,
            members: 5,
          },
        ])
      )
    ).toEqual([
      {
        categoryId: 'c1',
        slug: 'outillage',
        label: 'Outillage',
        searches: 15,
        members: 10,
      },
    ])
  })
})

describe('trendBarPercent', () => {
  it('is proportional to the most shared entry, with a visible minimum', () => {
    expect(trendBarPercent(10, 10)).toBe(100)
    expect(trendBarPercent(5, 10)).toBe(50)
    expect(trendBarPercent(0, 10)).toBe(4)
    expect(trendBarPercent(5, 0)).toBe(0)
  })
})

describe('search links', () => {
  it('searches the term within the community or the network', () => {
    expect(searchTrendTermUrl('perceuse visseuse', 'circle', 'atelier')).toBe(
      '/pooling?q=perceuse+visseuse&in=c:atelier'
    )
    expect(searchTrendTermUrl('scie', 'network', 'reseau-ouest')).toBe(
      '/pooling?q=scie&in=n:reseau-ouest'
    )
  })

  it('searches the category within the community', () => {
    expect(searchTrendCategoryUrl('outillage', 'circle', 'atelier')).toBe(
      '/pooling?in=c:atelier&cat=outillage'
    )
  })
})

describe('searchTrendsView', () => {
  it('says there is not enough when the API masks the counts', () => {
    expect(
      searchTrendsView(
        trends({
          totalSearches: null,
          distinctMembers: null,
          othersSearches: null,
        })
      )
    ).toEqual({ kind: 'notEnough' })
  })

  it('reads the lists and the totals otherwise', () => {
    expect(
      searchTrendsView(
        trends({
          trendsJson: '[{"term":"perceuse","searches":10,"members":5}]',
          othersSearches: null,
        })
      )
    ).toEqual({
      kind: 'trends',
      trends: [{ term: 'perceuse', searches: 10, members: 5 }],
      categories: [],
      totalSearches: 20,
      distinctMembers: 10,
      othersSearches: 0,
    })
  })
})
