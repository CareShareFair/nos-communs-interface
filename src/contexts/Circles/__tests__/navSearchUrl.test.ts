import { describe, expect, it } from 'vitest'

import { parseUrl } from '@/components/views/pooling/Search/v2/__tests__/parseUrl'

import { navSearchUrl } from '../navSearchUrl'

describe('navSearchUrl', () => {
  it('encodes the characters that would break the query string', () => {
    const url = navSearchUrl('a&b#c')

    expect(url).not.toContain('#')
    expect(url).not.toContain('&b')
    expect(parseUrl(url).q).toBe('a&b#c')
  })

  it.each(['sono & lumière', 'a+b', '100% coton', 'chaise?pliante'])(
    'round-trips %s',
    (terms) => {
      expect(parseUrl(navSearchUrl(terms)).q).toBe(terms)
    }
  )

  it('opens the search with the term alone from another page', () => {
    expect(navSearchUrl('barnum')).toBe('/pooling?q=barnum')
  })

  it('trims the term and drops it when blank', () => {
    expect(navSearchUrl('  barnum ')).toBe('/pooling?q=barnum')
    expect(navSearchUrl('   ')).toBe('/pooling')
  })

  it('keeps where, categories, sort and view of the current search, never a legacy for', () => {
    const current = parseUrl(
      '/pooling?q=barnum&for=lvc&in=c:lvc,n:grand-lyon&cat=mobilier,sono' +
        '&sort=price&view=map&page=3'
    )

    const url = navSearchUrl('sono & lumière', current)

    expect(parseUrl(url)).toMatchObject({
      q: 'sono & lumière',
      for: null,
      in: ['c:lvc', 'n:grand-lyon'],
      cat: ['mobilier', 'sono'],
      sort: 'price',
      view: 'map',
      page: 1,
    })
    expect(url).not.toContain('page=')
    expect(url).not.toContain('for=')
  })

  it('drops the fine-grained filters and the preview of the current search', () => {
    const current = parseUrl(
      '/pooling?q=barnum&in=c:lvc&from=2026-06-14&to=2026-06-15&qty=40' +
        '&radius=12&free=1&budget=15&nodeposit=1&preview=chaise'
    )

    expect(navSearchUrl('chaises', current)).toBe('/pooling?q=chaises&in=c:lvc')
  })

  it('clears the term but keeps the context when submitted empty', () => {
    const current = parseUrl('/pooling?q=barnum&in=c:lvc&page=2')

    expect(navSearchUrl('', current)).toBe('/pooling?in=c:lvc')
  })
})
