import { describe, expect, it } from 'vitest'

import {
  historyFor,
  searchParamsParsers,
  serializeSearchUrl,
  withPageReset,
} from '../searchParams'
import { parseUrl } from './parseUrl'

describe('search URL parsing', () => {
  it('gives the defaults for an empty URL', () => {
    const state = parseUrl('/pooling')

    expect(state).toMatchObject({
      q: '',
      for: null,
      in: [],
      cat: [],
      from: null,
      to: null,
      qty: null,
      radius: null,
      around: null,
      bbox: null,
      free: false,
      budget: null,
      hidemine: false,
      comanaged: false,
      forcommunities: false,
      formembers: false,
      nodeposit: false,
      photos: false,
      new: false,
      sort: 'relevance',
      view: 'grid',
      page: 1,
      preview: null,
      highlight: null,
    })
  })

  it('reads every criterion of a full URL', () => {
    const state = parseUrl(
      '/pooling?q=barnum&for=lvc&in=c:lvc,n:grand-lyon&cat=mobilier,sono' +
        '&from=2026-06-14&to=2026-06-15&qty=40&radius=12&around=45.76,4.83' +
        '&bbox=4.7,45.7,4.9,45.8&free=1&budget=15&hidemine=1&comanaged=1' +
        '&forcommunities=1&formembers=1' +
        '&nodeposit=1&photos=1&new=1&sort=price&view=map&page=3&preview=chaise' +
        '&highlight=table'
    )

    expect(state).toEqual({
      q: 'barnum',
      for: 'lvc',
      in: ['c:lvc', 'n:grand-lyon'],
      cat: ['mobilier', 'sono'],
      from: '2026-06-14',
      to: '2026-06-15',
      qty: 40,
      radius: 12,
      around: '45.76,4.83',
      bbox: [4.7, 45.7, 4.9, 45.8],
      free: true,
      budget: 15,
      hidemine: true,
      comanaged: true,
      forcommunities: true,
      formembers: true,
      nodeposit: true,
      photos: true,
      new: true,
      sort: 'price',
      view: 'map',
      page: 3,
      preview: 'chaise',
      highlight: 'table',
    })
  })

  it('falls back to the default on malformed values', () => {
    const state = parseUrl(
      '/pooling?in=all,lvc,c:,x:y,c:ok&from=14/06/2026&to=2026-13-45&qty=0' +
        '&radius=-3&bbox=1,2,3&free=yes&budget=abc&sort=cheapest&view=table&page=0'
    )

    expect(state.in).toEqual(['all', 'c:ok'])
    expect(state.from).toBeNull()
    expect(state.to).toBeNull()
    expect(state.qty).toBeNull()
    expect(state.radius).toBeNull()
    expect(state.bbox).toBeNull()
    expect(state.free).toBe(false)
    expect(state.budget).toBeNull()
    expect(state.sort).toBe('relevance')
    expect(state.view).toBe('grid')
    expect(state.page).toBe(1)
  })

  it('drops a radius over the 100 km the API applies, like a saved search', () => {
    expect(parseUrl('/pooling?radius=100').radius).toBe(100)
    expect(parseUrl('/pooling?radius=500').radius).toBeNull()
  })

  it('reads the legacy views as their successor, not inherited keys', () => {
    expect(parseUrl('/pooling?view=list').view).toBe('grid')
    expect(parseUrl('/pooling?view=mixed').view).toBe('map')
    expect(parseUrl('/pooling?view=toString').view).toBe('grid')
    expect(parseUrl('/pooling?view=constructor').view).toBe('grid')
    expect(parseUrl('/pooling?view=__proto__').view).toBe('grid')
  })

  it('rejects an inverted map area', () => {
    expect(parseUrl('/pooling?bbox=4.7,45.8,4.9,45.7').bbox).toBeNull()
  })
})

describe('search URL serialization', () => {
  it('omits default values', () => {
    expect(
      serializeSearchUrl('/pooling', {
        q: '',
        in: [],
        cat: [],
        free: false,
        sort: 'relevance',
        view: 'grid',
        page: 1,
      })
    ).toBe('/pooling')
  })

  it('writes criteria with short keys', () => {
    expect(
      serializeSearchUrl('/pooling', {
        q: 'barnum',
        cat: ['mobilier', 'sono'],
        in: ['c:lvc'],
        free: true,
        page: 2,
      })
    ).toBe('/pooling?q=barnum&in=c:lvc&cat=mobilier,sono&free=1&page=2')
  })

  it('encodes the characters that would break the query string', () => {
    const url = serializeSearchUrl('/pooling', { q: 'sono & lumière #2 a+b' })

    expect(url).not.toContain('&lumi')
    expect(url).not.toContain('#')
    expect(parseUrl(url).q).toBe('sono & lumière #2 a+b')
  })

  it('round-trips a full search', () => {
    const url = serializeSearchUrl('/pooling', {
      q: 'chaises',
      for: 'me',
      in: ['n:grand-lyon', 'c:qcr'],
      cat: ['mobilier'],
      from: '2026-06-14',
      to: '2026-06-15',
      qty: 40,
      bbox: [4.7, 45.7, 4.9, 45.8],
      nodeposit: true,
      sort: 'newest',
      view: 'map',
      page: 2,
    })

    expect(parseUrl(url)).toMatchObject({
      q: 'chaises',
      for: 'me',
      in: ['n:grand-lyon', 'c:qcr'],
      cat: ['mobilier'],
      from: '2026-06-14',
      to: '2026-06-15',
      qty: 40,
      bbox: [4.7, 45.7, 4.9, 45.8],
      nodeposit: true,
      sort: 'newest',
      view: 'map',
      page: 2,
    })
  })
})

describe('historyFor', () => {
  it('pushes a new entry for a new search', () => {
    expect(historyFor({ q: 'chaises' })).toBe('push')
    expect(historyFor({ cat: ['sono'] })).toBe('push')
    expect(historyFor({ in: ['c:lvc'] })).toBe('push')
    expect(historyFor({ page: 2 })).toBe('push')
    expect(historyFor({ q: 'chaises', free: true })).toBe('push')
  })

  it('replaces the entry for presentation and fine-grained filters', () => {
    expect(historyFor({ sort: 'price' })).toBe('replace')
    expect(historyFor({ view: 'map' })).toBe('replace')
    expect(historyFor({ free: true, radius: 12 })).toBe('replace')
  })

  it('sets no per-key history option that would override the update', () => {
    for (const parser of Object.values(searchParamsParsers)) {
      expect(parser.history).toBeUndefined()
    }
  })
})

describe('withPageReset', () => {
  it('restarts pagination when the results change', () => {
    expect(withPageReset({ cat: ['sono'] })).toEqual({
      cat: ['sono'],
      page: null,
    })
  })

  it('keeps the page for presentation changes', () => {
    expect(withPageReset({ view: 'map' })).toEqual({ view: 'map' })
    expect(withPageReset({ preview: 'chaise' })).toEqual({ preview: 'chaise' })
    expect(withPageReset({ highlight: null })).toEqual({ highlight: null })
  })

  it('keeps the page for the dates and the quantity, which do not change the results', () => {
    expect(withPageReset({ from: '2026-06-14', to: null })).toEqual({
      from: '2026-06-14',
      to: null,
    })
    expect(withPageReset({ qty: 40 })).toEqual({ qty: 40 })
  })

  it('keeps an explicit page', () => {
    expect(withPageReset({ page: 4 })).toEqual({ page: 4 })
  })
})
