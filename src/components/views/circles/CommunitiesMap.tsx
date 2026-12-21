import { Box, Grid, GridItem, Text } from '@chakra-ui/react'
import { type ReactNode, useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'
import { CreateCommunityCTA } from '@/components/molecules/CTA/communities/CreateCommunityCTA'
import { isLatLon } from '@/components/molecules/Map/latLon'
import { MapCircleModal } from '@/components/molecules/Map/MapCircleModal'
import { mapPopupCss } from '@/components/molecules/Map/mapPopup'
import { circleSeats } from '@/components/molecules/Map/seats/circleSeats'
import { seatCss } from '@/components/molecules/Map/seats/seatElement'
import { joinNames } from '@/components/molecules/Map/seats/seatGroups'
import {
  SEAT_ZOOM,
  useFitSeats,
} from '@/components/molecules/Map/seats/useFitSeats'
import { useSeatLandmarks } from '@/components/molecules/Map/seats/useSeatLandmarks'
import { CommunitiesMap_CommunityFragment } from '@/graphql/api/generated'
import { DEFAULT_CAMERA, type MapCamera, useMap } from '@/hooks/useMap'

type Props = {
  communities: CommunitiesMap_CommunityFragment[]
  /** Beside the map (default: the call to create a community); null for none. */
  aside?: ReactNode
}

/** Around the user until the communities are fitted; France without a position. */
const userCamera = (
  latitude?: number | string | null,
  longitude?: number | string | null
): MapCamera => {
  const point = { lat: Number(latitude), lon: Number(longitude) }

  return latitude != null && longitude != null && isLatLon(point)
    ? { center: [point.lon, point.lat], zoom: SEAT_ZOOM }
    : DEFAULT_CAMERA
}

/**
 * The communities on a map, each at its seat (`useSeatLandmarks`: its avatar, its name where
 * there is room, communities at one place listed by their shared avatar). Picking one opens
 * its card in a dialog.
 */
export const CommunitiesMap = ({ communities, aside }: Props) => {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const [selected, setSelected] =
    useState<CommunitiesMap_CommunityFragment | null>(null)
  const { containerRef, map, available, motion } = useMap({
    initialCamera: userCamera(user?.latitude, user?.longitude),
    fullscreenControl: 'bottom-right',
    geolocateControl: 'bottom-right',
  })

  const seats = useMemo(() => circleSeats(communities), [communities])
  useFitSeats(map, seats, motion)

  const onPick = useCallback(
    (slug: string) => {
      // The dialog opens over the page, not over a map in fullscreen.
      if (document.fullscreenElement) {
        void document.exitFullscreen()
      }
      setSelected(communities.find((c) => c.slug === slug) ?? null)
    },
    [communities]
  )
  const label = useCallback(
    (name: string) => t('communities.map.seat', { name }),
    [t]
  )
  const groupLabel = useCallback(
    (names: string[]) =>
      t('communities.map.seats', {
        names: joinNames(names, i18n.language),
      }),
    [t, i18n.language]
  )
  useSeatLandmarks({
    map,
    seats,
    label,
    groupLabel,
    closeLabel: t('communities.map.closeList'),
    onPick,
  })

  const asideContent = aside !== undefined ? aside : <CreateCommunityCTA />

  return (
    <Grid
      templateColumns={{ base: '1fr', md: '3fr 1fr' }}
      gap={{ base: 4, md: 8 }}
    >
      <GridItem>
        <Box
          role="region"
          aria-label={t('communities.map.label')}
          height="calc(100vh - 200px)"
          width="full"
          rounded="xl"
          // `clip`, not `hidden`: focusing an avatar out of view must not scroll the map away.
          overflow="clip"
          bg="bg.muted"
          css={[seatCss, mapPopupCss]}
          data-testid="communities-map"
        >
          {available ? (
            <Box ref={containerRef} width="full" height="full" />
          ) : (
            <Text p={6} color="fg.muted" textAlign="center">
              {t('communities.map.unavailable')}
            </Text>
          )}
        </Box>
      </GridItem>
      {asideContent !== null && (
        <GridItem
          position="sticky"
          top="100px"
          height="fit-content"
          minW={0}
          maxW="100%"
        >
          {asideContent}
        </GridItem>
      )}
      <MapCircleModal
        selectedCircle={selected}
        onCloseModal={() => setSelected(null)}
      />
    </Grid>
  )
}
