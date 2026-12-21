import { Box, Text } from '@chakra-ui/react'
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { mapPopupCss } from '@/components/molecules/Map/mapPopup'
import { seatCss } from '@/components/molecules/Map/seats/seatElement'
import { joinNames } from '@/components/molecules/Map/seats/seatGroups'
import { useSeatLandmarks } from '@/components/molecules/Map/seats/useSeatLandmarks'
import { useMap } from '@/hooks/useMap'

import { SHEET_FOLDED_HEIGHT } from '../layout/MobileMapSheet'
import type { AvailabilityIndex } from '../results/availabilityBatch'
import type { OpenPreview } from '../results/resultRow'
import type { SearchResultMaterial } from '../results/SearchResultRow'
import type { SearchBbox } from '../searchParams'
import { MapHoverCard } from './MapHoverCard'
import { searchMapCss } from './pinStyles'
import { SearchAreaButton } from './SearchAreaButton'
import { useCircleSeats } from './useCircleSeats'
import { useHoverCardData } from './useHoverCardData'
import { useHoverSync } from './useHoverSync'
import { useMapAreaSearch } from './useMapAreaSearch'
import {
  type FitPadding,
  MAP_MAX_ZOOM,
  RESULTS_LAYER,
  useResultPins,
} from './useResultPins'
import { useResultsGeoJson } from './useResultsGeoJson'

/** Map controls clear of a sheet over the bottom of the map. */
const CHROME_AT_TOP = {
  navigationControl: 'top-right',
  logoPosition: 'top-left',
  attributionPosition: 'top-left',
} as const

export type SearchMapProps = {
  /** The page of results: one pin per pickup place of each. */
  materials: ReadonlyArray<SearchResultMaterial>
  /** Rank of the page's first result in the whole search (its row's position). */
  firstPosition?: number
  /** Availability of the page at the searched dates: the pins tell it (none without dates). */
  availability?: AvailabilityIndex
  /** Result whose preview is open: its pins stand out. */
  selectedSlug: string | null
  /** Refit on each new result set (false once the results follow the map, US-21). */
  fitToResults?: boolean
  fitPadding?: FitPadding
  /**
   * Something covers the bottom of the map (the mobile sheet): the zoom buttons, the
   * engine's wordmark and the attribution go to the top, where they stay visible and usable.
   */
  bottomCovered?: boolean
  onOpenPreview: OpenPreview
  /** The map area searched (`around=map`): the map opens on it. */
  area?: SearchBbox | null
  /** "Search this area", offered after the user moved the map. */
  onSearchArea?: (bbox: SearchBbox) => void
  /** The visible area after each move. */
  onViewport?: (bbox: SearchBbox) => void
  /** The seat of one of my communities picked: search in that community. */
  onPickCircle?: (slug: string) => void
}

/**
 * The results on a map: clustered pins (a click on a group zooms in, a click on a pin
 * opens the result's preview) and, as discreet landmarks under them, the seats of my
 * communities (an avatar each, named beside it where there is room; a click searches in the
 * community, or lists the communities of seats that stack). A pointer resting on a pin or a
 * seat (or the keyboard focus) grows it into a larger card (`MapHoverCard`). The map is never the only way to a result: the list beside it (or the sheet
 * over it) has them all, and the pins are named buttons reachable with the keyboard. Load it
 * with `next/dynamic` and `ssr: false`: the map library needs a browser and weighs ~1 MB.
 */
export const SearchMap = ({
  materials,
  firstPosition = 1,
  availability,
  selectedSlug,
  fitToResults = true,
  fitPadding,
  bottomCovered = false,
  onOpenPreview,
  area = null,
  onSearchArea,
  onViewport,
  onPickCircle,
}: SearchMapProps) => {
  const { t, i18n } = useTranslation()
  const { containerRef, map, available, motion } = useMap({
    maxZoom: MAP_MAX_ZOOM,
    ...(bottomCovered ? CHROME_AT_TOP : {}),
  })
  const pins = useResultsGeoJson(materials, firstPosition, availability)
  const seats = useCircleSeats()
  const { store: hover } = useHoverSync()
  const hoverCards = useHoverCardData(materials, seats, availability)
  // The region the hover card is laid over (and kept inside).
  const [region, setRegion] = useState<HTMLDivElement | null>(null)
  const areaSearch = useMapAreaSearch({
    map,
    area,
    onViewport,
    coveredBottom: bottomCovered ? SHEET_FOLDED_HEIGHT : 0,
  })

  const onOpen = useCallback(
    (slug: string, trigger: HTMLElement, rank: number) =>
      onOpenPreview(slug, trigger, rank, 'map'),
    [onOpenPreview]
  )
  const clusterLabel = useCallback(
    (count: number) => t('pooling.search.v2.map.cluster', { count }),
    [t]
  )
  const placeLabel = useCallback(
    (count: number) => t('pooling.search.v2.map.place', { count }),
    [t]
  )
  useResultPins({
    map,
    pins,
    selectedSlug,
    fitToResults,
    fitPadding,
    onOpen,
    clusterLabel,
    placeLabel,
    closeLabel: t('pooling.search.v2.map.closePlace'),
    motion,
    hover,
  })

  const seatLabel = useCallback(
    (name: string) => t('pooling.search.v2.map.seat', { name }),
    [t]
  )
  const seatsLabel = useCallback(
    (names: string[]) =>
      t('pooling.search.v2.map.seats', {
        names: joinNames(names, i18n.language),
      }),
    [t, i18n.language]
  )
  useSeatLandmarks({
    map,
    seats,
    below: RESULTS_LAYER,
    label: seatLabel,
    groupLabel: seatsLabel,
    closeLabel: t('pooling.search.v2.map.closePlace'),
    onPick: onPickCircle,
  })

  const unplaced = materials.length > 0 && pins.features.length === 0

  return (
    <Box
      ref={setRegion}
      role="region"
      aria-label={t('pooling.search.v2.map.label')}
      position="relative"
      width="full"
      height="full"
      // `clip`, not `hidden`: focusing a pin out of view must not scroll the map away.
      overflow="clip"
      bg="bg.muted"
      // Its own stacking context: a raised pin never climbs over the sheet above the map.
      isolation="isolate"
      css={[searchMapCss, seatCss, mapPopupCss]}
      data-testid="search-map"
    >
      {available ? (
        // Sized, not positioned: the engine's stylesheet makes its container `position: relative`.
        <Box ref={containerRef} width="full" height="full" />
      ) : (
        <Text p={6} color="fg.muted" textAlign="center">
          {t('pooling.search.v2.map.unavailable')}
        </Text>
      )}
      {available && (
        <MapHoverCard
          region={region}
          map={map}
          data={hoverCards}
          hover={hover}
        />
      )}
      {available && onSearchArea && areaSearch.moved && (
        <SearchAreaButton
          compact={bottomCovered}
          onClick={() => {
            const bbox = areaSearch.take()
            if (bbox) {
              onSearchArea(bbox)
            }
            // The button goes away: the focus stays on the map the user was moving.
            map?.getCanvas().focus({ preventScroll: true })
          }}
        />
      )}
      {available && unplaced && !areaSearch.moved && (
        <Text
          position="absolute"
          top={3}
          insetX={3}
          mx="auto"
          w="fit-content"
          maxW="calc(100% - 1.5rem)"
          px={3}
          py={1.5}
          rounded="full"
          bg="bg.panel"
          borderWidth="2px"
          borderColor="border.muted"
          textStyle="sm"
          textAlign="center"
          role="status"
        >
          {t('pooling.search.v2.map.noPosition')}
        </Text>
      )}
    </Box>
  )
}
