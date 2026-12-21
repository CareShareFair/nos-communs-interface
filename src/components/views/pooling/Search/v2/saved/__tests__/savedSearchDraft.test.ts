import { describe, expect, it } from 'vitest'

import {
  criteriaRecap,
  defaultSearchName,
  humanizeSlug,
  type SavedSearchLabels,
  whereSlugLabel,
} from '../savedSearchDraft'

const labels: SavedSearchLabels = {
  t: (key, options) =>
    options ? `${key}:${Object.values(options).join(',')}` : key,
  categoryLabel: (slug) => `#${slug}`,
  formatDay: (day) => day.slice(5),
  whereLabel: (entry) => (entry === 'c:lvc' ? 'Lyon Vélo Club' : entry),
}

describe('criteriaRecap', () => {
  it('lists the query, for whom, where, then the filter chips in the page order', () => {
    expect(
      criteriaRecap(
        {
          q: 'chaises',
          in: ['c:lvc', 'n:grand-lyon'],
          cat: ['mobilier'],
          from: '2026-06-14',
          to: '2026-06-15',
          qty: 40,
          radius: 12,
          free: true,
          photos: true,
        },
        { ...labels, forName: 'Lyon Vélo Club' }
      )
    ).toEqual([
      'chaises',
      'pooling.search.v2.save.recap.for:Lyon Vélo Club',
      'Lyon Vélo Club',
      'n:grand-lyon',
      'pooling.search.v2.chips.dates:06-14,06-15',
      'pooling.search.v2.chips.qty:40',
      '#mobilier',
      'pooling.search.v2.chips.radius:12',
      'pooling.search.v2.chips.free',
      'pooling.search.v2.chips.photos',
    ])
  })

  it('is empty for the empty search', () => {
    expect(criteriaRecap({}, labels)).toEqual([])
  })
})

describe('defaultSearchName', () => {
  it('joins the recap with middle dots', () => {
    expect(
      defaultSearchName(
        { q: 'chaises', cat: ['mobilier'], qty: 40 },
        labels,
        ''
      )
    ).toBe('chaises · pooling.search.v2.chips.qty:40 · #mobilier')
  })

  it('falls back for the empty search', () => {
    expect(defaultSearchName({}, labels, 'Everything new')).toBe(
      'Everything new'
    )
  })

  it('stops adding parts past 80 characters', () => {
    const name = defaultSearchName(
      { q: 'a'.repeat(70), cat: ['mobilier', 'sono'], free: true },
      labels,
      ''
    )

    expect(name).toBe('a'.repeat(70))
  })
})

describe('slug labels', () => {
  it('humanises a slug', () => {
    expect(humanizeSlug('grand-lyon_events')).toBe('Grand lyon events')
    expect(whereSlugLabel('n:grand-lyon')).toBe('Grand lyon')
    expect(whereSlugLabel('c:lvc')).toBe('Lvc')
  })
})
