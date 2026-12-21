import { describe, expect, it } from 'vitest'

import { parseUrl } from '../../__tests__/parseUrl'
import { appliedSearchKeys, toSearchMaterialsVariables } from '../../searchArgs'
import { type SearchState, serializeSearchUrl } from '../../searchParams'
import { activeFilterChips, type ChipLabels } from '../activeFilters'
import {
  AROUND_ADDRESS,
  aroundOptions,
  aroundPatch,
  defaultAround,
  type DistanceOrigins,
  hasOrigin,
  selectedAround,
  sliderRadius,
} from '../distanceFacet'

const origins = (
  overrides: Partial<DistanceOrigins> = {}
): DistanceOrigins => ({
  forCircle: null,
  seatNames: new Map([
    ['lvc', 'Lyon Vélo Club'],
    ['qcr', 'Quartier Croix-Rousse'],
  ]),
  me: false,
  map: false,
  ...overrides,
})
const LVC = { slug: 'lvc', name: 'Lyon Vélo Club' }

const labels: ChipLabels = {
  t: (key, options) =>
    options ? `${key}:${Object.values(options).join(',')}` : key,
  categoryLabel: (slug) => slug,
  formatDay: (day) => day,
}

/** Chips of a URL as the page computes them: from what was actually sent to the API. */
const chipsOf = (url: string, previousAround: string | null = null) => {
  const state = parseUrl(url)
  const applied = appliedSearchKeys(
    toSearchMaterialsVariables(state, new Set())
  )

  return activeFilterChips(state, applied, { ...labels, previousAround })
}

/** The URL after removing the chip `key`. */
const urlAfterRemoving = (
  url: string,
  key: string,
  previousAround: string | null = null
) => {
  const state = parseUrl(url)
  const chip = chipsOf(url, previousAround).find((item) => item.key === key)
  const next = { ...state, ...chip?.remove } as SearchState

  return serializeSearchUrl('/pooling', next)
}

describe('defaultAround', () => {
  it('is the seat of the circle searched for, else my position, else none', () => {
    expect(defaultAround(origins({ forCircle: LVC, me: true }))).toBe('c:lvc')
    expect(defaultAround(origins({ me: true }))).toBe('me')
    expect(defaultAround(origins())).toBeNull()
  })
})

describe('aroundOptions', () => {
  it('offers the seat, my position, an address and the map when shown', () => {
    expect(
      aroundOptions(origins({ forCircle: LVC, me: true, map: true }), null).map(
        (option) => option.value
      )
    ).toEqual(['c:lvc', 'me', AROUND_ADDRESS, 'map'])
  })

  it('names the community of a link that is not the one searched for', () => {
    expect(aroundOptions(origins({ me: true }), 'c:qcr')).toEqual([
      { value: 'c:qcr', kind: 'circle', name: 'Quartier Croix-Rousse' },
      { value: 'me', kind: 'me' },
      { value: AROUND_ADDRESS, kind: 'address' },
    ])
  })

  it('keeps the map area of the URL even when the map is not shown', () => {
    expect(
      aroundOptions(origins(), 'map').map((option) => option.value)
    ).toEqual([AROUND_ADDRESS, 'map'])
  })
})

describe('selectedAround', () => {
  it('shows the default origin when the URL has none', () => {
    expect(selectedAround(null, origins({ forCircle: LVC }))).toBe('c:lvc')
    expect(selectedAround(null, origins())).toBe('')
  })

  it('shows a point as the address choice', () => {
    expect(selectedAround('45.76,4.83', origins())).toBe(AROUND_ADDRESS)
    expect(selectedAround('map', origins())).toBe('map')
  })
})

describe('aroundPatch', () => {
  const lvc = origins({ forCircle: LVC, me: true })

  it('writes the default origin as no around', () => {
    expect(aroundPatch('c:lvc', { around: 'me' }, lvc)).toEqual({
      around: null,
    })
    expect(aroundPatch('me', { around: null }, lvc)).toEqual({ around: 'me' })
  })

  it('drops the map area when leaving it', () => {
    expect(aroundPatch('me', { around: 'map' }, lvc)).toEqual({
      around: 'me',
      bbox: null,
    })
  })

  it('leaves the address and the map area to their own controls', () => {
    expect(aroundPatch(AROUND_ADDRESS, { around: null }, lvc)).toBeNull()
    expect(aroundPatch('map', { around: null }, lvc)).toBeNull()
  })
})

describe('hasOrigin / sliderRadius', () => {
  it('needs an origin in the URL or a default one', () => {
    expect(hasOrigin(null, origins())).toBe(false)
    expect(hasOrigin('45.7,4.8', origins())).toBe(true)
    expect(hasOrigin(null, origins({ me: true }))).toBe(true)
  })

  it('puts "any distance" at the far end and bounds the radius', () => {
    expect(sliderRadius(null)).toBe(30)
    expect(sliderRadius(12)).toBe(12)
    expect(sliderRadius(48)).toBe(30)
  })
})

describe('distance chips ↔ URL', () => {
  it('shows "N km" once a radius is set, and removing it keeps the origin', () => {
    expect(chipsOf('/pooling?around=me').map((chip) => chip.key)).toEqual([])

    const url = '/pooling?around=c:lvc&radius=12'
    expect(chipsOf(url).map((chip) => chip.label)).toEqual([
      'pooling.search.v2.chips.radius:12',
    ])
    expect(urlAfterRemoving(url, 'radius')).toBe('/pooling?around=c:lvc')
  })

  it('shows "Map area" for the map area, without the radius it replaces', () => {
    const url = '/pooling?around=map&bbox=4.7,45.7,4.9,45.8&radius=12'

    expect(chipsOf(url).map((chip) => chip.label)).toEqual([
      'pooling.search.v2.chips.bbox',
    ])
  })

  it('measures from the previous origin again when the map area chip is removed', () => {
    const url = '/pooling?around=map&bbox=4.7,45.7,4.9,45.8&radius=12'

    expect(urlAfterRemoving(url, 'bbox', 'c:lvc')).toBe(
      '/pooling?radius=12&around=c:lvc'
    )
    expect(urlAfterRemoving(url, 'bbox')).toBe('/pooling?radius=12')
  })
})
