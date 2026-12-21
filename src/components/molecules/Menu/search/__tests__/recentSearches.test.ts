import { beforeEach, describe, expect, it } from 'vitest'

import {
  readRecentSearches,
  recentSearchesKey,
  rememberRecentSearch,
} from '../recentSearches'

describe('recent searches', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('starts empty and keeps the latest term first', () => {
    expect(readRecentSearches('/users/camille')).toEqual([])

    rememberRecentSearch('/users/camille', ' barnum ')
    rememberRecentSearch('/users/camille', 'sono')

    expect(readRecentSearches('/users/camille')).toEqual(['sono', 'barnum'])
  })

  it('moves a term searched again to the top instead of repeating it', () => {
    rememberRecentSearch('/users/camille', 'barnum')
    rememberRecentSearch('/users/camille', 'sono')
    rememberRecentSearch('/users/camille', 'Barnum')

    expect(readRecentSearches('/users/camille')).toEqual(['Barnum', 'sono'])
  })

  it('keeps five terms at most', () => {
    for (const term of ['a', 'b', 'c', 'd', 'e', 'f']) {
      rememberRecentSearch('/users/camille', term)
    }

    expect(readRecentSearches('/users/camille')).toEqual([
      'f',
      'e',
      'd',
      'c',
      'b',
    ])
  })

  it('is kept per account', () => {
    rememberRecentSearch('/users/camille', 'barnum')

    expect(readRecentSearches('/users/jean')).toEqual([])
    expect(readRecentSearches(null)).toEqual([])
    expect(recentSearchesKey(null)).toBe(recentSearchesKey(undefined))
  })

  it('ignores an empty term and a corrupted store', () => {
    rememberRecentSearch('/users/camille', '   ')
    expect(readRecentSearches('/users/camille')).toEqual([])

    window.localStorage.setItem(recentSearchesKey('/users/camille'), '{oops')
    expect(readRecentSearches('/users/camille')).toEqual([])

    window.localStorage.setItem(
      recentSearchesKey('/users/camille'),
      JSON.stringify([1, '', 'ok'])
    )
    expect(readRecentSearches('/users/camille')).toEqual(['ok'])
  })
})
