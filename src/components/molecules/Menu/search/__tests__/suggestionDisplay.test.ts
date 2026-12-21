import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'

import { describeSuggestion } from '../suggestionDisplay'
import type { SuggestionItem } from '../suggestions'

const t = ((key: string, options?: Record<string, unknown>) =>
  options ? `${key}(${JSON.stringify(options)})` : key) as unknown as TFunction

const material = (
  overrides: Partial<Extract<SuggestionItem, { kind: 'material' }>['material']>
): SuggestionItem => ({
  kind: 'material',
  value: 'material:barnum',
  material: {
    iri: '/materials/barnum',
    slug: 'barnum',
    name: 'Barnum 3x3',
    ownerLabel: 'MJC Monplaisir',
    distanceKm: 5.8,
    priceCents: 1250,
    periodType: 'half_day',
    isFree: false,
    ...overrides,
  },
})

describe('describeSuggestion', () => {
  it('describes a category with its path and its count in my scope', () => {
    const display = describeSuggestion(
      {
        kind: 'category',
        value: 'category:chaises',
        category: {
          id: 'c1',
          slug: 'chaises',
          label: 'Chaises',
          path: ['Mobilier'],
          count: 7,
        },
      },
      t,
      'fr'
    )

    expect(display.title).toBe('Chaises')
    expect(display.description).toBe(
      'pooling.search.v2.suggestions.category · Mobilier › Chaises'
    )
    expect(display.meta).toBe(
      'pooling.search.v2.suggestions.materials({"count":7})'
    )
  })

  it('shows no count when the index could not count', () => {
    const display = describeSuggestion(
      {
        kind: 'category',
        value: 'category:chaises',
        category: {
          id: 'c1',
          slug: 'chaises',
          label: 'Chaises',
          path: [],
          count: null,
        },
      },
      t,
      'fr'
    )

    expect(display.meta).toBeNull()
  })

  it('prices a material per period, or says it is free', () => {
    const priced = describeSuggestion(material({}), t, 'fr')
    expect(priced.description).toBe(
      'MJC Monplaisir · pooling.search.v2.result.distance({"distance":"5,8"})'
    )
    expect(priced.meta).toContain(
      'pooling.search.v2.suggestions.period.halfDay'
    )
    expect(
      describeSuggestion(material({ periodType: 'fortnight' }), t, 'fr').meta
    ).not.toContain('pricePerPeriod')

    expect(describeSuggestion(material({ isFree: true }), t, 'fr').meta).toBe(
      'pooling.search.v2.result.free'
    )
    expect(
      describeSuggestion(
        material({ priceCents: null, ownerLabel: null, distanceKm: null }),
        t,
        'fr'
      )
    ).toMatchObject({ description: null, meta: null })
  })

  it('names the type of a community from its enum value', () => {
    const display = describeSuggestion(
      {
        kind: 'circle',
        value: 'circle:mairie',
        circle: {
          iri: '/circles/mairie',
          slug: 'mairie',
          name: 'Mairie de Clisson',
          type: 'local_authority',
        },
      },
      t,
      'fr'
    )

    expect(display.description).toBe(
      'pooling.search.v2.suggestions.community · communities.new.type.localAuthority'
    )
  })

  it('labels the free-text row with what is typed', () => {
    expect(
      describeSuggestion(
        { kind: 'query', value: 'query', term: 'chai' },
        t,
        'fr'
      ).title
    ).toBe('pooling.search.v2.suggestions.searchFor({"query":"chai"})')
  })
})
