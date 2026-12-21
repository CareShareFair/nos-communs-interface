import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'

import {
  clampRect,
  DEFAULT_SIZES,
  defaultRectAt,
  describeZone,
  isComplete,
  layoutToZones,
  MIN_ZONE_SIZE,
  pointerToPercent,
  type Rect,
  requiredZoneIds,
  type Zones,
  zonesToLayout,
} from '../signatureZonesUtils'

const ALL = requiredZoneIds({ owner: true, borrower: true })

const rect = (overrides: Partial<Rect> = {}): Rect => ({
  page: 1,
  x: 10,
  y: 70,
  w: 35,
  h: 4,
  ...overrides,
})

const fullZones: Zones = {
  'owner:0:text': rect(),
  'owner:0:signature': rect({ y: 76, h: 9 }),
  'borrower:text': rect({ x: 55 }),
  'borrower:signature': rect({ x: 55, y: 76, h: 9, page: 2 }),
}

describe('DEFAULT_SIZES', () => {
  it('gives the text zone a single line and the signature zone more room', () => {
    expect(DEFAULT_SIZES.text).toEqual({ w: 35, h: 4 })
    expect(DEFAULT_SIZES.signature).toEqual({ w: 35, h: 9 })
  })
})

describe('clampRect', () => {
  it('keeps a rect that already fits', () => {
    expect(clampRect(rect())).toEqual(rect())
  })

  it('pushes a rect overflowing the right and bottom edges back inside', () => {
    expect(clampRect(rect({ x: 80, y: 99 }))).toEqual(rect({ x: 65, y: 96 }))
  })

  it('pushes a rect overflowing the left and top edges back inside', () => {
    expect(clampRect(rect({ x: -12, y: -3 }))).toEqual(rect({ x: 0, y: 0 }))
  })

  it('grows a rect below the minimum size', () => {
    const clamped = clampRect(rect({ w: 1, h: 0.5 }))
    expect(clamped.w).toBe(MIN_ZONE_SIZE.w)
    expect(clamped.h).toBe(MIN_ZONE_SIZE.h)
  })

  it('shrinks a rect larger than the page', () => {
    expect(clampRect(rect({ x: 20, y: 5, w: 140, h: 120 }))).toEqual(
      rect({ x: 0, y: 0, w: 100, h: 100 })
    )
  })

  it('rounds to a hundredth of a percent and never lets x + w exceed 100', () => {
    const clamped = clampRect(rect({ x: 99, w: 35.123456, y: 99, h: 9.876543 }))
    expect(clamped.w).toBe(35.12)
    expect(clamped.h).toBe(9.88)
    expect(clamped.x + clamped.w).toBeLessThanOrEqual(100)
    expect(clamped.y + clamped.h).toBeLessThanOrEqual(100)
  })

  it('stays within bounds for awkward floating point sizes', () => {
    for (let w = 5; w <= 100; w += 0.37) {
      const clamped = clampRect(rect({ x: 100, y: 100, w, h: w }))
      expect(clamped.x + clamped.w).toBeLessThanOrEqual(100)
      expect(clamped.y + clamped.h).toBeLessThanOrEqual(100)
      expect(clamped.x).toBeGreaterThanOrEqual(0)
    }
  })

  it('treats non-finite values as zero', () => {
    expect(
      clampRect(rect({ x: Number.NaN, y: Number.POSITIVE_INFINITY }))
    ).toEqual(rect({ x: 0, y: 0 }))
  })
})

describe('defaultRectAt', () => {
  it('centres the rect on the point', () => {
    expect(defaultRectAt({ x: 50, y: 50 }, DEFAULT_SIZES.signature, 3)).toEqual(
      {
        page: 3,
        x: 32.5,
        y: 45.5,
        w: 35,
        h: 9,
      }
    )
  })

  it('keeps a rect placed near a corner inside the page', () => {
    expect(defaultRectAt({ x: 99, y: 1 }, DEFAULT_SIZES.text, 1)).toEqual({
      page: 1,
      x: 65,
      y: 0,
      w: 35,
      h: 4,
    })
  })
})

describe('requiredZoneIds', () => {
  it('lists both zones of each party still to sign, community first', () => {
    expect(ALL).toEqual([
      'owner:0:text',
      'owner:0:signature',
      'borrower:text',
      'borrower:signature',
    ])
  })

  it('leaves out a party that already signed on paper', () => {
    expect(requiredZoneIds({ owner: false, borrower: true })).toEqual([
      'borrower:text',
      'borrower:signature',
    ])
    expect(requiredZoneIds({ owner: true, borrower: false })).toEqual([
      'owner:0:text',
      'owner:0:signature',
    ])
    expect(requiredZoneIds({ owner: false, borrower: false })).toEqual([])
  })
})

describe('isComplete', () => {
  it('is true once every required zone is placed', () => {
    expect(isComplete(fullZones, ALL)).toBe(true)
  })

  it('is false while a required zone is missing', () => {
    const { 'borrower:signature': _, ...zones } = fullZones
    expect(isComplete(zones, ALL)).toBe(false)
  })

  it('ignores zones that are not required', () => {
    const zones: Zones = {
      'borrower:text': fullZones['borrower:text'],
      'borrower:signature': fullZones['borrower:signature'],
    }
    expect(
      isComplete(zones, requiredZoneIds({ owner: false, borrower: true }))
    ).toBe(true)
  })

  it('is false when nothing is required, as there is nothing to send', () => {
    expect(isComplete({}, [])).toBe(false)
  })
})

describe('zonesToLayout', () => {
  it('builds the v2 layout the API expects', () => {
    expect(zonesToLayout(fullZones, ALL)).toEqual({
      complete: true,
      layout: {
        version: 2,
        boxes: {
          'owner:0': {
            text: fullZones['owner:0:text'],
            signature: fullZones['owner:0:signature'],
          },
          borrower: {
            text: fullZones['borrower:text'],
            signature: fullZones['borrower:signature'],
          },
        },
      },
    })
  })

  it('only keeps the required parties', () => {
    const borrowerOnly = requiredZoneIds({ owner: false, borrower: true })
    const { layout, complete } = zonesToLayout(fullZones, borrowerOnly)
    expect(complete).toBe(true)
    expect(Object.keys(layout.boxes)).toEqual(['borrower'])
  })

  it('leaves out a party with a single placed zone and reports the layout incomplete', () => {
    const { 'owner:0:signature': _, ...zones } = fullZones
    const { layout, complete } = zonesToLayout(zones, ALL)
    expect(complete).toBe(false)
    expect(Object.keys(layout.boxes)).toEqual(['borrower'])
  })

  it('round-trips through layoutToZones', () => {
    const { layout } = zonesToLayout(fullZones, ALL)
    expect(layoutToZones(JSON.parse(JSON.stringify(layout)), 2)).toEqual(
      fullZones
    )
  })
})

describe('layoutToZones', () => {
  const layout = zonesToLayout(fullZones, ALL).layout

  it('drops zones on pages the document does not have', () => {
    const zones = layoutToZones(layout, 1)
    expect(zones['borrower:signature']).toBeUndefined()
    expect(zones['borrower:text']).toEqual(fullZones['borrower:text'])
  })

  it('drops every zone while the page count is unknown', () => {
    expect(layoutToZones(layout, 0)).toEqual({})
  })

  it('ignores unknown parties and kinds', () => {
    const zones = layoutToZones(
      {
        version: 2,
        boxes: {
          'owner:1': { text: rect(), signature: rect() },
          borrower: { text: rect(), initials: rect(), signature: 'nope' },
        },
      },
      3
    )
    expect(zones).toEqual({ 'borrower:text': rect() })
  })

  it('drops malformed rects and clamps the others into the page', () => {
    const zones = layoutToZones(
      {
        version: 2,
        boxes: {
          'owner:0': {
            text: { page: 1.5, x: 1, y: 1, w: 35, h: 4 },
            signature: { page: 1, x: 90, y: 1, w: 35, h: 9 },
          },
          borrower: {
            text: { page: 1, x: '10', y: 1, w: 35, h: 4 },
            signature: { page: 0, x: 1, y: 1, w: 35, h: 9 },
          },
        },
      },
      3
    )
    expect(zones).toEqual({
      'owner:0:signature': { page: 1, x: 65, y: 1, w: 35, h: 9 },
    })
  })

  it.each([
    ['null', null],
    ['a string', 'layout'],
    ['an array', []],
    [
      'a v1 layout',
      {
        boxes: {
          borrower: { xPct: 10, textYPct: 70, signatureYPct: 76, widthPct: 35 },
        },
      },
    ],
    ['a v2 layout without boxes', { version: 2 }],
    ['a v2 layout with array boxes', { version: 2, boxes: [] }],
  ])('returns no zone for %s', (_label, input) => {
    expect(layoutToZones(input, 3)).toEqual({})
  })
})

describe('pointerToPercent', () => {
  const overlay = { left: 100, top: 50, width: 400, height: 800 }

  it('converts a pointer position into a percentage of the overlay', () => {
    expect(pointerToPercent(200, 250, overlay)).toEqual({ x: 25, y: 25 })
  })

  it('clamps positions outside the overlay', () => {
    expect(pointerToPercent(50, 900, overlay)).toEqual({ x: 0, y: 100 })
  })

  it('returns the origin for an overlay with no size yet', () => {
    expect(
      pointerToPercent(10, 10, { left: 0, top: 0, width: 0, height: 0 })
    ).toEqual({
      x: 0,
      y: 0,
    })
  })
})

describe('describeZone', () => {
  const t = ((key: string, options?: Record<string, unknown>) =>
    options ? `${key} ${JSON.stringify(options)}` : key) as unknown as TFunction

  it('names a placed zone with its page and rounded position', () => {
    expect(
      describeZone('borrower:signature', rect({ page: 2, x: 10.4, y: 69.6 }), t)
    ).toBe(
      'pooling.booking.externalDocument.zones.describe.placed {"zone":"pooling.booking.externalDocument.zones.label.borrowerSignature","page":2,"x":10,"y":70}'
    )
  })

  it('names a zone still to place', () => {
    expect(describeZone('owner:0:text', undefined, t)).toBe(
      'pooling.booking.externalDocument.zones.describe.unplaced {"zone":"pooling.booking.externalDocument.zones.label.ownerText"}'
    )
  })
})
