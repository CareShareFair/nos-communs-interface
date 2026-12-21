import { describe, expect, it } from 'vitest'

import { parseJsonArray } from '../fleetSectionModel'

describe('parseJsonArray', () => {
  it('returns empty array for null, empty string', () => {
    expect(parseJsonArray(null)).toEqual([])
    expect(parseJsonArray(undefined)).toEqual([])
    expect(parseJsonArray('')).toEqual([])
  })

  it('parses JSON array', () => {
    expect(parseJsonArray<number>('[1,2,3]')).toEqual([1, 2, 3])
  })

  it('returns empty array for invalid JSON or non-array', () => {
    expect(parseJsonArray('{ "a": 1 }')).toEqual([])
    expect(parseJsonArray('not-json')).toEqual([])
  })
})
