import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'

import type { Rect, Zones } from '../signatureZonesUtils'
import { announceZonesChange } from '../zoneAnnouncementUtils'

const t = ((key: string, options?: Record<string, unknown>) =>
  options ? `${key} ${JSON.stringify(options)}` : key) as unknown as TFunction

const rect = (overrides: Partial<Rect> = {}): Rect => ({
  page: 1,
  x: 10,
  y: 70,
  w: 35,
  h: 4,
  ...overrides,
})

const ZONE = 'pooling.booking.externalDocument.zones.label.ownerText'

describe('announceZonesChange', () => {
  it('says nothing when no zone changed', () => {
    const zones: Zones = { 'owner:0:text': rect() }
    expect(announceZonesChange(zones, { ...zones }, t)).toBeNull()
  })

  it('announces a placed zone with its page', () => {
    const next: Zones = { 'owner:0:text': rect({ page: 2 }) }
    expect(announceZonesChange({}, next, t)).toEqual({
      page: 2,
      text: `pooling.booking.externalDocument.zones.announce.placed ${JSON.stringify({ zone: ZONE, page: 2 })}`,
    })
  })

  it('announces a zone placed again on another page as placed', () => {
    const prev: Zones = { 'owner:0:text': rect() }
    const next: Zones = { 'owner:0:text': rect({ page: 3 }) }
    expect(announceZonesChange(prev, next, t)?.text).toContain(
      'zones.announce.placed'
    )
  })

  it('describes the new position of a moved zone', () => {
    const prev: Zones = { 'owner:0:text': rect() }
    const next: Zones = { 'owner:0:text': rect({ x: 11 }) }
    expect(announceZonesChange(prev, next, t)).toEqual({
      page: 1,
      text: `pooling.booking.externalDocument.zones.describe.placed ${JSON.stringify({ zone: ZONE, page: 1, x: 11, y: 70 })}`,
    })
  })

  it('gives the new size of a resized zone', () => {
    const prev: Zones = { 'owner:0:text': rect() }
    const next: Zones = { 'owner:0:text': rect({ w: 40 }) }
    expect(announceZonesChange(prev, next, t)?.text).toBe(
      `pooling.booking.externalDocument.zones.announce.resized ${JSON.stringify({ zone: ZONE, w: 40, h: 4 })}`
    )
  })

  it('announces a removed zone on the page it left', () => {
    const prev: Zones = { 'owner:0:text': rect({ page: 2 }) }
    expect(announceZonesChange(prev, {}, t)).toEqual({
      page: 2,
      text: `pooling.booking.externalDocument.zones.announce.removed ${JSON.stringify({ zone: ZONE })}`,
    })
  })

  it('sums up a prefill of several zones', () => {
    const next: Zones = {
      'owner:0:text': rect({ page: 2 }),
      'owner:0:signature': rect({ page: 2, h: 9 }),
    }
    expect(announceZonesChange({}, next, t)).toEqual({
      page: 2,
      text: 'pooling.booking.externalDocument.zones.announce.restored',
    })
  })

  it('stays quiet when zones past the last page are dropped', () => {
    const prev: Zones = {
      'owner:0:text': rect({ page: 4 }),
      'owner:0:signature': rect({ page: 4 }),
    }
    expect(announceZonesChange(prev, {}, t)).toBeNull()
  })
})
