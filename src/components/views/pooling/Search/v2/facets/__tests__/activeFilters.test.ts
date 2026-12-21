import { describe, expect, it } from 'vitest'

import { parseUrl } from '../../__tests__/parseUrl'
import type { SearchState } from '../../searchParams'
import {
  activeFilterChips,
  type ChipLabels,
  clearFiltersPatch,
} from '../activeFilters'

const labels: ChipLabels = {
  t: (key, options) =>
    options ? `${key}:${Object.values(options).join(',')}` : key,
  categoryLabel: (slug) => `#${slug}`,
  formatDay: (day) => day.slice(5),
}

const everything = new Set<keyof SearchState>([
  'from',
  'to',
  'qty',
  'cat',
  'radius',
  'around',
  'free',
  'budget',
  'comanaged',
  'hidemine',
  'forcommunities',
  'formembers',
  'nodeposit',
  'photos',
  'new',
  'bbox',
  'in',
])

describe('activeFilterChips', () => {
  it('lists one chip per category, removing only that one', () => {
    const state = parseUrl('/pooling?cat=mobilier,sono&q=barnum')
    const chips = activeFilterChips(state, new Set(['cat', 'q']), labels)

    expect(chips.map((chip) => [chip.label, chip.remove])).toEqual([
      ['#mobilier', { cat: ['sono'] }],
      ['#sono', { cat: ['mobilier'] }],
    ])
  })

  it('follows the prototype order', () => {
    const state = parseUrl(
      '/pooling?new=1&bbox=4,45,5,46&free=1&cat=sono&qty=40&from=2026-06-14&to=2026-06-15&radius=12&budget=5&hidemine=1&forcommunities=1&formembers=1&comanaged=1&nodeposit=1&photos=1'
    )

    expect(
      activeFilterChips(state, everything, labels).map((chip) => chip.key)
    ).toEqual([
      'dates',
      'qty',
      'cat:sono',
      'radius',
      'free',
      'budget',
      'comanaged',
      'hidemine',
      'forcommunities',
      'formembers',
      'nodeposit',
      'photos',
      'new',
      'bbox',
    ])
  })

  it('names the hidden materials and who a material is lent to', () => {
    expect(
      activeFilterChips(
        parseUrl('/pooling?hidemine=1&forcommunities=1&formembers=1'),
        everything,
        labels
      ).map((chip) => [chip.label, chip.remove])
    ).toEqual([
      ['pooling.search.v2.chips.hideMine', { hidemine: null }],
      ['pooling.search.v2.chips.forCommunities', { forcommunities: null }],
      ['pooling.search.v2.chips.forMembers', { formembers: null }],
    ])
  })

  it('labels dates and removes both bounds together', () => {
    const [both] = activeFilterChips(
      parseUrl('/pooling?from=2026-06-14&to=2026-06-15'),
      everything,
      labels
    )
    expect(both.label).toBe('pooling.search.v2.chips.dates:06-14,06-15')
    expect(both.remove).toEqual({ from: null, to: null })

    const [from] = activeFilterChips(
      parseUrl('/pooling?from=2026-06-14'),
      everything,
      labels
    )
    expect(from.label).toBe('pooling.search.v2.chips.dateFrom:06-14')
  })

  it('labels a single day by itself', () => {
    const [day] = activeFilterChips(
      parseUrl('/pooling?from=2026-06-14&to=2026-06-14'),
      everything,
      labels
    )
    expect(day.label).toBe('pooling.search.v2.chips.dateFrom:06-14')
  })

  it('shows the dates and the quantity, which the page applies itself', () => {
    const state = parseUrl('/pooling?from=2026-06-14&qty=40&free=1')

    expect(
      activeFilterChips(state, new Set(), labels).map((chip) => [
        chip.key,
        chip.label,
      ])
    ).toEqual([
      ['dates', 'pooling.search.v2.chips.dateFrom:06-14'],
      ['qty', 'pooling.search.v2.chips.qty:40'],
    ])
  })

  it('never shows "where" as a chip', () => {
    expect(
      activeFilterChips(parseUrl('/pooling?in=c:lvc'), everything, labels)
    ).toEqual([])
  })

  it('hides the criteria the API did not receive', () => {
    const state = parseUrl('/pooling?free=1&cat=sono')

    expect(
      activeFilterChips(state, new Set(['cat']), labels).map((chip) => chip.key)
    ).toEqual(['cat:sono'])
  })
})

describe('clearFiltersPatch', () => {
  it('keeps the query, for whom, where, the sort and the view', () => {
    const state = parseUrl(
      '/pooling?q=barnum&for=lvc&in=c:qcr&sort=price&view=list&cat=sono&free=1&qty=4&page=3&preview=abc'
    )

    expect(clearFiltersPatch(state)).toEqual({
      cat: null,
      free: null,
      qty: null,
      page: null,
      preview: null,
    })
  })

  it('is empty when nothing is set', () => {
    expect(clearFiltersPatch(parseUrl('/pooling?q=barnum&in=all'))).toEqual({})
  })
})
