import { describe, expect, it } from 'vitest'

import { searchParamsParsers, type SearchState } from '../../searchParams'
import {
  activeFiltersBySection,
  initialOpenSections,
  parseStoredSections,
  toStoredSections,
} from '../facetSectionModel'

const state = (patch: Partial<SearchState> = {}): SearchState => {
  const defaults = Object.fromEntries(
    Object.entries(searchParamsParsers).map(([key, parser]) => [
      key,
      'defaultValue' in parser ? parser.defaultValue : null,
    ])
  ) as SearchState

  return { ...defaults, ...patch }
}

const none = {
  dates: 0,
  quantity: 0,
  price: 0,
  distance: 0,
  categories: 0,
  other: 0,
  scope: 0,
}

describe('activeFiltersBySection', () => {
  it('counts nothing on a bare search, "all" included', () => {
    expect(activeFiltersBySection(state({ in: ['all'] }))).toEqual(none)
  })

  it('counts each active filter in its section', () => {
    expect(
      activeFiltersBySection(
        state({
          from: '2026-06-13',
          qty: 4,
          free: true,
          budget: 10,
          radius: 5,
          bbox: [4.7, 45.7, 4.9, 45.8],
          nodeposit: true,
          new: true,
          hidemine: true,
          comanaged: true,
          cat: ['sono', 'mobilier'],
          in: ['c:qcr'],
        })
      )
    ).toEqual({
      dates: 1,
      quantity: 1,
      price: 2,
      distance: 2,
      categories: 2,
      other: 4,
      scope: 1,
    })
  })

  it('counts who a material is lent to only acting for a community', () => {
    const lentTo = state({ forcommunities: true, formembers: true })

    expect(activeFiltersBySection(lentTo, true).other).toBe(2)
    expect(activeFiltersBySection(lentTo).other).toBe(0)
  })
})

describe('initialOpenSections', () => {
  it('opens dates and quantity on a first visit', () => {
    expect(initialOpenSections(none, null)).toEqual(['dates', 'quantity'])
  })

  it('follows what the device remembers, sections with a filter open', () => {
    expect(
      initialOpenSections(
        { ...none, other: 1 },
        { dates: false, price: true, other: false }
      )
    ).toEqual(['quantity', 'price', 'other'])
  })
})

describe('stored sections', () => {
  it('stores every section as open or closed', () => {
    expect(toStoredSections(['price'])).toEqual({
      dates: false,
      quantity: false,
      price: true,
      distance: false,
      categories: false,
      other: false,
      scope: false,
    })
  })

  it.each([null, '', 'nope', '[]', '"x"', 'null'])(
    'ignores an unreadable value (%s)',
    (raw) => {
      expect(parseStoredSections(raw)).toBeNull()
    }
  )

  it('keeps only known sections with a boolean', () => {
    expect(
      parseStoredSections('{"dates":false,"price":"yes","legacy":true}')
    ).toEqual({ dates: false })
  })
})
