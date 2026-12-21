import { describe, expect, it } from 'vitest'

import {
  deepLinkSelection,
  isTargetContext,
  loadBookingDeepLink,
  resolveBookingFor,
  serializeBookingDeepLink,
} from '../bookingDeepLink'

const USER = '/users/camille'
const ADMINISTERED = [{ slug: 'lvc', name: 'La Vie Collective' }]

describe('booking deep link URL', () => {
  it('reads book, dates, quantity and for', () => {
    expect(
      loadBookingDeepLink(
        '?book=1&start=2026-06-14&end=2026-06-15&qty=40&for=lvc'
      )
    ).toEqual({
      book: true,
      start: '2026-06-14',
      end: '2026-06-15',
      qty: 40,
      for: 'lvc',
    })
  })

  it('drops malformed values instead of failing', () => {
    expect(
      loadBookingDeepLink('?book=yes&start=14/06&end=2026-13-45&qty=0')
    ).toEqual({ book: false, start: null, end: null, qty: null, for: null })
    expect(loadBookingDeepLink('?qty=-3').qty).toBeNull()
    expect(loadBookingDeepLink('?qty=2.5').qty).toBeNull()
  })

  it('reads nothing on a plain material URL', () => {
    expect(loadBookingDeepLink('')).toEqual({
      book: false,
      start: null,
      end: null,
      qty: null,
      for: null,
    })
  })

  it('serializes only what is set', () => {
    expect(serializeBookingDeepLink('/pooling/barnum', {})).toBe(
      '/pooling/barnum'
    )
    expect(
      serializeBookingDeepLink('/pooling/barnum', {
        book: false,
        start: null,
        qty: null,
        for: null,
      })
    ).toBe('/pooling/barnum')
    expect(
      serializeBookingDeepLink('/pooling/barnum', {
        book: true,
        start: '2026-06-14',
        end: '2026-06-15',
        qty: 2,
        for: 'lvc',
      })
    ).toBe(
      '/pooling/barnum?book=1&start=2026-06-14&end=2026-06-15&qty=2&for=lvc'
    )
  })
})

describe('deepLinkSelection', () => {
  it('is null without dates nor quantity', () => {
    expect(deepLinkSelection({ start: null, end: null, qty: null })).toBeNull()
    // An end alone is no selection.
    expect(
      deepLinkSelection({ start: null, end: '2026-06-15', qty: null })
    ).toBeNull()
  })

  it('keeps the dates and the quantity', () => {
    expect(
      deepLinkSelection({ start: '2026-06-14', end: '2026-06-15', qty: 40 })
    ).toEqual({ startDate: '2026-06-14', endDate: '2026-06-15', quantity: 40 })
  })

  it('reads a missing or earlier end as the first day', () => {
    expect(
      deepLinkSelection({ start: '2026-06-14', end: null, qty: null })
    ).toEqual({
      startDate: '2026-06-14',
      endDate: '2026-06-14',
      quantity: null,
    })
    expect(
      deepLinkSelection({ start: '2026-06-14', end: '2026-06-01', qty: null })
        ?.endDate
    ).toBe('2026-06-14')
  })

  it('carries a quantity without dates', () => {
    expect(deepLinkSelection({ start: null, end: null, qty: 3 })).toEqual({
      startDate: null,
      endDate: null,
      quantity: 3,
    })
  })
})

describe('resolveBookingFor', () => {
  it('is null without for or signed out', () => {
    expect(resolveBookingFor(null, ADMINISTERED, USER)).toBeNull()
    expect(resolveBookingFor('lvc', ADMINISTERED, null)).toBeNull()
  })

  it('books for me', () => {
    expect(resolveBookingFor('me', ADMINISTERED, USER)).toEqual({
      kind: 'me',
      iri: USER,
    })
  })

  it('books for a circle I administer', () => {
    expect(resolveBookingFor('lvc', ADMINISTERED, USER)).toEqual({
      kind: 'circle',
      iri: '/circles/lvc',
      slug: 'lvc',
      name: 'La Vie Collective',
    })
  })

  it('falls back to me for a circle I do not administer', () => {
    expect(resolveBookingFor('mjc', ADMINISTERED, USER)).toEqual({
      kind: 'rejected',
      iri: USER,
      slug: 'mjc',
    })
  })
})

describe('isTargetContext', () => {
  const circle = resolveBookingFor('lvc', ADMINISTERED, USER)!
  const me = resolveBookingFor('me', ADMINISTERED, USER)!
  const rejected = resolveBookingFor('mjc', ADMINISTERED, USER)!

  it('matches a circle only in that circle', () => {
    expect(
      isTargetContext(circle, { contextIri: '/circles/lvc', isUser: false })
    ).toBe(true)
    expect(
      isTargetContext(circle, { contextIri: '/circles/mjc', isUser: false })
    ).toBe(false)
    expect(isTargetContext(circle, { contextIri: null, isUser: true })).toBe(
      false
    )
  })

  it('matches me (or the fallback to me) in my own context only', () => {
    expect(isTargetContext(me, { contextIri: null, isUser: true })).toBe(true)
    expect(isTargetContext(me, { contextIri: USER, isUser: true })).toBe(true)
    expect(
      isTargetContext(rejected, { contextIri: '/circles/lvc', isUser: false })
    ).toBe(false)
  })
})
