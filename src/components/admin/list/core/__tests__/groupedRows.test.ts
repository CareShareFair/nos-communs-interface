import { describe, expect, it } from 'vitest'

import {
  chunks,
  distinctIds,
  groupedHeaders,
  pairRowKey,
  parseGroupedGroups,
  parseGroupedPairs,
} from '../groupedRows'

const pair = (groupValue: string | null, id: string) => ({
  groupValue,
  groupLabel: groupValue === null ? null : groupValue.toUpperCase(),
  id,
})

describe('grouped rows', () => {
  it('parses the pairs and groups of a page, dropping malformed entries', () => {
    expect(
      parseGroupedPairs(
        JSON.stringify([pair('a', 'u1'), { id: 3 }, pair(null, 'u2')])
      )
    ).toEqual([pair('a', 'u1'), pair(null, 'u2')])
    expect(parseGroupedPairs('not json')).toEqual([])
    expect(
      parseGroupedGroups(
        '[{"value":"a","label":"A","count":2},{"value":null,"label":null,"count":1},{"value":"b"}]'
      )
    ).toEqual([
      { value: 'a', label: 'A', count: 2 },
      { value: null, label: null, count: 1 },
    ])
  })

  it('reads each user once, in order, in slices of at most 50 ids', () => {
    const pairs = [pair('a', 'u1'), pair('a', 'u2'), pair('b', 'u1')]
    expect(distinctIds(pairs)).toEqual(['u1', 'u2'])
    const ids = Array.from({ length: 120 }, (_, index) => `u${index}`)
    expect(chunks(ids, 50).map((slice) => slice.length)).toEqual([50, 50, 20])
  })

  it('tells apart the rows of a user repeated in two groups', () => {
    expect(pairRowKey('a', 'u1')).not.toBe(pairRowKey('b', 'u1'))
    expect(pairRowKey(null, 'u1')).not.toBe(pairRowKey('a', 'u1'))
  })

  it('heads each group with its whole-list total, the group without value last', () => {
    const rows = [
      pair('a', 'u1'),
      pair('a', 'u2'),
      pair('b', 'u1'),
      pair(null, 'u3'),
    ]
    const groups = [
      { value: 'a', label: 'A', count: 5 },
      { value: 'b', label: 'B', count: 1 },
      { value: null, label: null, count: 2 },
    ]
    expect(groupedHeaders(rows, groups)).toEqual([
      { index: 0, value: 'a', label: 'A', total: 5, countOnPage: 2 },
      { index: 2, value: 'b', label: 'B', total: 1, countOnPage: 1 },
      { index: 3, value: null, label: null, total: 2, countOnPage: 1 },
    ])
  })
})
