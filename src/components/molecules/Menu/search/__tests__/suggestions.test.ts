import { describe, expect, it } from 'vitest'

import { loadSearchParams } from '@/components/views/pooling/Search/v2/searchParams'

import {
  EMPTY_SUGGESTION_GROUPS,
  parseSuggestionGroups,
  type SuggestionGroups,
} from '../suggestionGroups'
import {
  buildSuggestionItems,
  draftAfterPick,
  suggestionTerm,
  suggestionUrl,
} from '../suggestions'

const groups: SuggestionGroups = {
  categories: [
    {
      id: 'c1',
      slug: 'chaises',
      label: 'Chaises',
      path: ['Mobilier'],
      count: 7,
    },
  ],
  materials: [
    {
      iri: '/materials/chaise-pliante',
      slug: 'chaise-pliante',
      name: 'Chaise pliante',
      ownerLabel: 'Gétigné Collectif',
      distanceKm: 3.2,
      priceCents: 0,
      periodType: 'day',
      isFree: true,
    },
  ],
  circles: [
    {
      iri: '/circles/lvc',
      slug: 'lvc',
      name: 'Lyon Vélo Club',
      type: 'association',
    },
  ],
  networks: [{ iri: '/networks/vega', slug: 'vega', name: 'VEGA' }],
}

const saved = {
  id: '/material_search_alerts/1',
  name: 'Chaises à Clisson',
  searchUrlQuery: 'q=chaises&cat=chaises%2Cmobilier&photos=1',
}

const current = (search: string) =>
  loadSearchParams(new URLSearchParams(search))

describe('parseSuggestionGroups', () => {
  it('reads the four groups of the API payload', () => {
    const parsed = parseSuggestionGroups(JSON.stringify(groups))

    expect(parsed).toEqual(groups)
  })

  it('never breaks on a malformed payload', () => {
    expect(parseSuggestionGroups(null)).toBe(EMPTY_SUGGESTION_GROUPS)
    expect(parseSuggestionGroups('not json')).toBe(EMPTY_SUGGESTION_GROUPS)
    expect(parseSuggestionGroups('[1,2]')).toBe(EMPTY_SUGGESTION_GROUPS)
    expect(
      parseSuggestionGroups(
        JSON.stringify({
          categories: [{ slug: 'x' }, { slug: 'ok', label: 'Ok' }],
          materials: 'nope',
          circles: [null, { slug: 'lvc', name: 'LVC' }],
        })
      )
    ).toEqual({
      categories: [
        { id: 'ok', slug: 'ok', label: 'Ok', path: [], count: null },
      ],
      materials: [],
      circles: [{ iri: '/circles/lvc', slug: 'lvc', name: 'LVC', type: null }],
      networks: [],
    })
  })
})

describe('buildSuggestionItems', () => {
  it('proposes the recent then the saved searches for an empty field', () => {
    const items = buildSuggestionItems({
      q: '   ',
      groups,
      recents: ['barnum', 'sono'],
      saved: [saved],
      tenant: false,
    })

    expect(items.map((item) => item.kind)).toEqual([
      'recent',
      'recent',
      'saved',
    ])
    expect(items.map((item) => item.value)).toEqual([
      'recent:barnum',
      'recent:sono',
      `saved:${saved.id}`,
    ])
  })

  it('orders categories, materials, communities, networks and ends with the free text', () => {
    const items = buildSuggestionItems({
      q: ' chai ',
      groups,
      recents: ['barnum'],
      saved: [saved],
      tenant: false,
    })

    expect(items.map((item) => item.kind)).toEqual([
      'category',
      'material',
      'circle',
      'network',
      'query',
    ])
    expect(items.at(-1)).toMatchObject({ kind: 'query', term: 'chai' })
  })

  it('never proposes a network on a dedicated space', () => {
    const items = buildSuggestionItems({
      q: 'chai',
      groups,
      recents: [],
      saved: [],
      tenant: true,
    })

    expect(items.some((item) => item.kind === 'network')).toBe(false)
    expect(items.some((item) => item.kind === 'circle')).toBe(true)
  })

  it('always offers the free-text search of what is typed, even without any match', () => {
    const items = buildSuggestionItems({
      q: 'zzz',
      groups: EMPTY_SUGGESTION_GROUPS,
      recents: ['barnum'],
      saved: [],
      tenant: false,
    })

    expect(items).toEqual([{ kind: 'query', value: 'query', term: 'zzz' }])
  })
})

describe('suggestionUrl', () => {
  const items = buildSuggestionItems({
    q: 'chai',
    groups,
    recents: [],
    saved: [],
    tenant: false,
  })
  const byKind = (kind: string) => items.find((item) => item.kind === kind)!

  it('turns a category into the `cat` filter, dropping the typed text', () => {
    expect(suggestionUrl(byKind('category'), null, 'chai')).toBe(
      '/pooling?cat=chaises'
    )
  })

  it('keeps where I search from the current search, never a legacy for', () => {
    const state = current('q=chai&for=lvc&in=c:lvc&sort=price&page=3&free=1')

    expect(suggestionUrl(byKind('category'), state, 'chai')).toBe(
      '/pooling?in=c:lvc&cat=chaises&sort=price'
    )
    expect(suggestionUrl(byKind('circle'), state, 'chai')).toBe(
      '/pooling?in=c:lvc&sort=price'
    )
  })

  it('turns a community or a network into the `in` scope', () => {
    expect(suggestionUrl(byKind('circle'), null, 'chai')).toBe(
      '/pooling?in=c:lvc'
    )
    expect(suggestionUrl(byKind('network'), null, 'chai')).toBe(
      '/pooling?in=n:vega'
    )
  })

  it('opens the quick preview of a material over the results of the typed text', () => {
    expect(suggestionUrl(byKind('material'), null, ' chai ')).toBe(
      '/pooling?q=chai&preview=chaise-pliante'
    )
  })

  it('searches the free text like a submission would', () => {
    expect(
      suggestionUrl(byKind('query'), current('in=c:lvc&page=2'), 'chai')
    ).toBe('/pooling?q=chai&in=c:lvc')
  })

  it('reopens a recent or a saved search', () => {
    const [recent, savedItem] = buildSuggestionItems({
      q: '',
      groups,
      recents: ['a&b'],
      saved: [saved],
      tenant: false,
    })

    expect(suggestionUrl(recent, null, '')).toBe('/pooling?q=a%26b')
    expect(suggestionUrl(savedItem, current('in=c:lvc'), '')).toBe(
      '/pooling?q=chaises&cat=chaises%2Cmobilier&photos=1'
    )
    expect(suggestionTerm(recent)).toBe('a&b')
    expect(suggestionTerm(savedItem)).toBeNull()
  })
})

describe('draftAfterPick', () => {
  const items = buildSuggestionItems({
    q: 'chai',
    groups,
    recents: [],
    saved: [],
    tenant: false,
  })
  const byKind = (kind: string) => items.find((item) => item.kind === kind)!

  it('empties the field for the rows whose URL drops the typed text', () => {
    for (const kind of ['category', 'circle', 'network']) {
      expect(draftAfterPick(byKind(kind), 'chai')).toBe('')
    }
  })

  it('keeps the typed text for a material or the free-text search', () => {
    expect(draftAfterPick(byKind('material'), 'chai')).toBe('chai')
    expect(draftAfterPick(byKind('query'), 'chai')).toBe('chai')
  })
})
