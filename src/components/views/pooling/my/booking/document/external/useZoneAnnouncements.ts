import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { Zones } from './signatureZonesUtils'
import {
  announceZonesChange,
  type ZoneAnnouncement,
} from './zoneAnnouncementUtils'

/**
 * Live-region text for the zone step: every change of the zones is worded once it lands in
 * the state; `announce` covers what the zones do not show (page navigation).
 */
export const useZoneAnnouncements = (zones: Zones) => {
  const { t } = useTranslation()
  const previous = useRef(zones)
  const [announcement, setAnnouncement] = useState<ZoneAnnouncement | null>(
    null
  )

  useEffect(() => {
    if (previous.current === zones) return
    const change = announceZonesChange(previous.current, zones, t)
    previous.current = zones
    if (change) setAnnouncement(change)
  }, [zones, t])

  const announce = useCallback(
    (page: number, text: string) => setAnnouncement({ page, text }),
    []
  )

  return { announcement, announce }
}
