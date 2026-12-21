import { describe, expect, it } from 'vitest'

import { parseUrl } from '../../__tests__/parseUrl'
import type { FacetToggles } from '../../searchFacets'
import {
  audienceCriteria,
  otherCriteria,
  parseBudget,
  priceCriteria,
  relationCriteria,
} from '../criteriaFacets'

const toggles: FacetToggles = {
  free: 9,
  withoutDeposit: 31,
  withPhotos: 27,
  addedThisMonth: 4,
  mine: 3,
  coManaged: 2,
  lentToCommunities: 5,
  lentToMembers: 8,
}

describe('relationCriteria', () => {
  it('shows my materials by default, "hide mine" counting what it hides', () => {
    const [hideMine, coManaged] = relationCriteria(
      parseUrl('/pooling'),
      toggles
    )

    expect(hideMine).toEqual({
      key: 'hidemine',
      checked: false,
      count: 3,
      toggle: { hidemine: true },
    })
    expect(coManaged).toEqual({
      key: 'comanaged',
      checked: false,
      count: 2,
      toggle: { comanaged: true },
    })
  })

  it('hides them with hidemine=1, and shows them again on a click', () => {
    const [hideMine] = relationCriteria(
      parseUrl('/pooling?hidemine=1'),
      toggles
    )

    expect(hideMine.checked).toBe(true)
    expect(hideMine.toggle).toEqual({ hidemine: null })
  })
})

describe('audienceCriteria', () => {
  it('flips who a material is lent to and reads its counters', () => {
    expect(
      audienceCriteria(parseUrl('/pooling?formembers=1'), toggles)
    ).toEqual([
      {
        key: 'forcommunities',
        checked: false,
        count: 5,
        toggle: { forcommunities: true },
      },
      {
        key: 'formembers',
        checked: true,
        count: 8,
        toggle: { formembers: null },
      },
    ])
  })
})

describe('priceCriteria and otherCriteria', () => {
  it('flip their URL flag and read their counter', () => {
    expect(priceCriteria(parseUrl('/pooling?free=1'), toggles)).toEqual([
      { key: 'free', checked: true, count: 9, toggle: { free: null } },
    ])
    expect(otherCriteria(parseUrl('/pooling?photos=1'), toggles)).toEqual([
      {
        key: 'nodeposit',
        checked: false,
        count: 31,
        toggle: { nodeposit: true },
      },
      { key: 'photos', checked: true, count: 27, toggle: { photos: null } },
      { key: 'new', checked: false, count: 4, toggle: { new: true } },
    ])
  })

  it('leaves the counters out while unknown', () => {
    expect(
      otherCriteria(parseUrl('/pooling'), null).map((item) => item.count)
    ).toEqual([null, null, null])
  })
})

describe('parseBudget', () => {
  it.each([
    ['15', 15],
    // Rounded up: the budget applied is never stricter than the one typed.
    [' 7,5 ', 8],
    ['7.01', 8],
    ['0,4', 1],
    ['0', 0],
    ['', null],
    ['  ', null],
    ['-3', undefined],
    ['abc', undefined],
  ])('reads %j as %j', (input, expected) => {
    expect(parseBudget(input)).toBe(expected)
  })
})
