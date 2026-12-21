import type { TFunction } from 'i18next'

import {
  describeZone,
  ZONE_IDS,
  type ZoneId,
  zoneLabel,
  type Zones,
} from './signatureZonesUtils'

/** Text for the live region, tied to the page whose overlay speaks it. */
export type ZoneAnnouncement = { page: number; text: string }

const KEY = 'pooling.booking.externalDocument.zones.announce'

const announceOne = (
  id: ZoneId,
  zones: { prev: Zones; next: Zones },
  t: TFunction
): ZoneAnnouncement => {
  const before = zones.prev[id]
  const after = zones.next[id]
  const zone = zoneLabel(id, t)
  if (!after) {
    return { page: before?.page ?? 1, text: t(`${KEY}.removed`, { zone }) }
  }
  if (!before || before.page !== after.page) {
    return {
      page: after.page,
      text: t(`${KEY}.placed`, { zone, page: after.page }),
    }
  }
  if (before.x === after.x && before.y === after.y) {
    return {
      page: after.page,
      text: t(`${KEY}.resized`, {
        zone,
        w: Math.round(after.w),
        h: Math.round(after.h),
      }),
    }
  }
  return { page: after.page, text: describeZone(id, after, t) }
}

/**
 * What changed between two states of the zones, worded for a screen reader. Derived from the
 * state rather than from each input, so clicks, drags and keys all speak the same way.
 */
export const announceZonesChange = (
  prev: Zones,
  next: Zones,
  t: TFunction
): ZoneAnnouncement | null => {
  const changed = ZONE_IDS.filter((id) => prev[id] !== next[id])
  if (changed.length === 0) return null
  if (changed.length === 1) return announceOne(changed[0], { prev, next }, t)

  // Several at once: the remembered layout was applied (or zones past the end were dropped).
  const added = changed.filter((id) => !prev[id] && next[id])
  if (added.length === 0) return null
  return { page: next[added[0]]?.page ?? 1, text: t(`${KEY}.restored`) }
}
