import { Box, VisuallyHidden } from '@chakra-ui/react'
import type React from 'react'
import { useTranslation } from 'react-i18next'

import {
  type PercentPoint,
  pointerToPercent,
  ZONE_IDS,
  type ZoneId,
  zoneLabel,
  type Zones,
} from './signatureZonesUtils'
import { ZoneBox, type ZoneBoxHandlers } from './ZoneBox'

type Props = ZoneBoxHandlers & {
  pageNumber: number
  numPages: number
  zones: Zones
  /** Zone a click (or Enter) on this page places; null once everything is placed. */
  active: ZoneId | null
  /** Live-region text for this page (empty when the last change was elsewhere). */
  announcement: string
  onPlace: (page: number, point: PercentPoint) => void
  describedBy?: string
}

const CENTRE: PercentPoint = { x: 50, y: 50 }

/** Clickable layer over one rendered page, holding the zones placed on it. */
export const ZoneOverlay = ({
  pageNumber,
  numPages,
  zones,
  active,
  announcement,
  onPlace,
  describedBy,
  ...handlers
}: Props) => {
  const { t } = useTranslation()
  const onPage = ZONE_IDS.filter((id) => zones[id]?.page === pageNumber)

  // Only clicks on the page itself place: a click ending a zone drag lands on the zone.
  const onClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!active || event.target !== event.currentTarget) return
    const rect = event.currentTarget.getBoundingClientRect()
    onPlace(pageNumber, pointerToPercent(event.clientX, event.clientY, rect))
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    if (active) onPlace(pageNumber, CENTRE)
  }

  const label = active
    ? t('pooling.booking.externalDocument.zones.page.placeHint', {
        page: pageNumber,
        count: numPages,
        zone: zoneLabel(active, t),
      })
    : t('pooling.booking.externalDocument.zones.page.label', {
        page: pageNumber,
        count: numPages,
      })

  return (
    <Box
      role="group"
      aria-label={label}
      tabIndex={0}
      position="absolute"
      inset={0}
      cursor={active ? 'crosshair' : 'default'}
      _focusVisible={{
        outline: '3px solid',
        outlineColor: 'colorPalette.focusRing',
        outlineOffset: '-3px',
      }}
      onClick={onClick}
      onKeyDown={onKeyDown}
    >
      {onPage.map((id) => {
        const rect = zones[id]
        return rect ? (
          <ZoneBox
            key={id}
            id={id}
            rect={rect}
            describedBy={describedBy}
            {...handlers}
          />
        ) : null
      })}
      <VisuallyHidden role="status" aria-live="polite">
        {announcement}
      </VisuallyHidden>
    </Box>
  )
}
