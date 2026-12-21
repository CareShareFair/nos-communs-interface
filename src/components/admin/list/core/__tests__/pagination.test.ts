import { describe, expect, it } from 'vitest'

import { pageBeyondLast, pageCount, pageCursor } from '../pagination'

describe('pagination', () => {
  it('reaches a page by its offset cursor', () => {
    expect(pageCursor(1, 20)).toBeUndefined()
    expect(atob(pageCursor(3, 20)!)).toBe('39')
  })

  it('counts pages, an empty list keeping its page 1', () => {
    expect(pageCount(0, 20)).toBe(1)
    expect(pageCount(41, 20)).toBe(3)
  })

  it('names the last page when a page lies beyond it', () => {
    expect(pageBeyondLast(99, 41, 20)).toBe(3)
    expect(pageBeyondLast(3, 0, 20)).toBe(1)
    expect(pageBeyondLast(3, 41, 20)).toBeNull()
    expect(pageBeyondLast(1, 0, 20)).toBeNull()
  })
})
