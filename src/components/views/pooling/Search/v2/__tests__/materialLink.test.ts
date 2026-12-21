import { describe, expect, it } from 'vitest'

import { loadBookingDeepLink } from '@/components/views/pooling/show/deepLink/bookingDeepLink'

import {
  materialLink,
  materialLinkCriteria,
  NO_LINK_CRITERIA,
} from '../materialLink'

describe('materialLinkCriteria', () => {
  it('takes the dates and the quantity of the search', () => {
    expect(
      materialLinkCriteria({ from: '2026-06-14', to: '2026-06-15', qty: 40 })
    ).toEqual({ from: '2026-06-14', to: '2026-06-15', qty: 40 })
  })

  it('drops an end without a start', () => {
    expect(
      materialLinkCriteria({ from: null, to: '2026-06-15', qty: null })
    ).toEqual(NO_LINK_CRITERIA)
  })
})

describe('materialLink', () => {
  it('is the plain page URL for a plain search', () => {
    expect(materialLink('chaise-pliante', NO_LINK_CRITERIA)).toBe(
      '/pooling/chaise-pliante'
    )
  })

  it('carries the dates and quantity, read back by the page, and no "for whom" (COM-269)', () => {
    const criteria = { from: '2026-06-14', to: '2026-06-15', qty: 2 }
    const url = materialLink('chaise-pliante', criteria, { book: true })

    expect(url).toBe(
      '/pooling/chaise-pliante?book=1&start=2026-06-14&end=2026-06-15&qty=2'
    )
    expect(loadBookingDeepLink(url.slice(url.indexOf('?')))).toEqual({
      book: true,
      start: '2026-06-14',
      end: '2026-06-15',
      qty: 2,
      for: null,
    })
  })

  it('prefers the quantity picked in the preview, and omits one unit', () => {
    const criteria = { ...NO_LINK_CRITERIA, qty: 2 }
    expect(materialLink('a', criteria, { quantity: 5 })).toBe(
      '/pooling/a?qty=5'
    )
    expect(materialLink('a', criteria, { quantity: 1 })).toBe('/pooling/a')
    expect(materialLink('a', criteria)).toBe('/pooling/a?qty=2')
  })
})
