import { Box, Flex, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuArrowRight, LuMapPin, LuPackage } from 'react-icons/lu'

import { ResultPill } from '../results/ResultPill'
import type { PinCardInfo, SeatCardInfo } from './hoverCardData'
import { pinPlace } from './hoverCardData'
import {
  PIN_PHOTO_INSET,
  pinPhotoHeight,
  SEAT_LOGO_INSET,
  SEAT_LOGO_SIZE,
} from './hoverCardMorph'

/**
 * The content of the hover cards of the map (`MapHoverCard`), laid out at the card's full
 * width: the shell around it grows from the marker and reveals it. Their picture (a result's
 * photo, a community's logo) is not here: it morphs from the marker's thumbnail on its own.
 */

export const PinCardBody = ({
  info,
  pinId,
}: {
  info: PinCardInfo
  pinId?: string
}) => {
  const { t } = useTranslation()
  const place = pinPlace(info, pinId)

  return (
    <Flex
      direction="column"
      gap={1}
      px={3}
      pb={3}
      // The photo morphs into this room (`MapHoverCard`).
      pt={`${pinPhotoHeight(!!info.picture) + PIN_PHOTO_INSET + 10}px`}
    >
      <Text textStyle="sm" fontWeight="bold" lineClamp={2}>
        {info.name}
      </Text>
      {info.owner && (
        <Text textStyle="xs" color="fg.muted" lineClamp={2}>
          {info.owner}
        </Text>
      )}
      {info.via && (
        <Text textStyle="xs" color="fg.muted" lineClamp={1}>
          {info.via}
        </Text>
      )}
      {place && (
        <Flex align="center" gap={1} textStyle="xs" color="fg.muted">
          <LuMapPin aria-hidden="true" style={{ flex: 'none' }} />
          <Text as="span" lineClamp={1}>
            {[
              t('pooling.search.v2.map.card.place', {
                index: place.index,
                total: place.total,
              }),
              place.label,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </Flex>
      )}
      <Flex align="center" gap={1.5} wrap="wrap" mt={1}>
        {info.priceLabel && (
          <Text as="span" textStyle="sm" fontWeight="bold" me={1}>
            {info.priceLabel}
          </Text>
        )}
        {info.availableLabel && (
          <ResultPill tone={info.availableTone}>
            {info.availableLabel}
          </ResultPill>
        )}
        {info.distanceLabel && (
          <ResultPill tone="neutral">{info.distanceLabel}</ResultPill>
        )}
      </Flex>
    </Flex>
  )
}

export const SeatCardBody = ({ info }: { info: SeatCardInfo }) => {
  const { t } = useTranslation()

  return (
    <Flex
      direction="column"
      gap={1}
      p={`${SEAT_LOGO_INSET}px`}
      // The logo morphs into this room (`MapHoverCard`); the map is physical, so is this side.
      pl={`${SEAT_LOGO_INSET * 2 + SEAT_LOGO_SIZE}px`}
      minH={`${SEAT_LOGO_INSET * 2 + SEAT_LOGO_SIZE}px`}
    >
      <Text textStyle="sm" fontWeight="bold" lineClamp={2}>
        {info.name}
      </Text>
      {info.city && (
        <Text textStyle="xs" color="fg.muted" lineClamp={1}>
          {info.city}
        </Text>
      )}
      <Text textStyle="xs" color="fg.muted">
        {info.resultCount > 0
          ? t('pooling.search.v2.map.card.seatResults', {
              count: info.resultCount,
            })
          : t('pooling.search.v2.map.card.seatNoResult')}
      </Text>
      <Flex
        align="center"
        gap={1}
        mt={1}
        textStyle="sm"
        fontWeight="bold"
        color="brand.fg"
      >
        {t('pooling.search.v2.map.card.seatOpen')}
        <LuArrowRight aria-hidden="true" />
      </Flex>
    </Flex>
  )
}

/** The picture of a card: a photo or logo over a placeholder (the package, an initial). */
export const CardPicture = ({
  src,
  initial,
}: {
  src: string | null
  initial?: string
}) => (
  <>
    <Flex
      position="absolute"
      inset={0}
      align="center"
      justify="center"
      color={initial ? 'brand.fg' : 'fg.subtle'}
      bg={initial ? 'brand.subtle' : 'bg.muted'}
      fontWeight="bold"
    >
      {initial ?? <LuPackage aria-hidden="true" />}
    </Flex>
    {src && (
      <Box
        asChild
        position="absolute"
        inset={0}
        width="full"
        height="full"
        objectFit="cover"
        bg={initial ? 'bg.panel' : undefined}
      >
        <img
          src={src}
          alt=""
          decoding="async"
          // A broken picture gives way to the placeholder under it.
          onError={(event) => {
            event.currentTarget.style.visibility = 'hidden'
          }}
        />
      </Box>
    )}
  </>
)
