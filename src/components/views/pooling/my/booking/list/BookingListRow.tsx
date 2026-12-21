import { Badge, Box, Flex, HStack, Image, Stack, Text } from '@chakra-ui/react'
import {
  getMaterialThumbnailImageFitProps,
  materialmainPicture,
  useImagePlaceholder,
} from '@utils/image'
import { moneyFormat } from '@utils/money'
import type { MouseEvent, SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronRight, LuRepeat } from 'react-icons/lu'

import { BookingStatusActionButton } from '@/components/atoms/Button/material/booking/BookingStatusActionButton'
import { BookingStatusBadge } from '@/components/molecules/Booking/BookingStatusBadge'
import { CircleLogo } from '@/components/molecules/User/Circle/CircleLogo'
import { Avatar } from '@/components/ui/avatar'
import { Checkbox } from '@/components/ui/checkbox'
import { useContextualPath } from '@/hooks/useContextualPath'
import { asListingType, isGiftOrSale } from '@/nosCommuns/listingType'
import { Link } from '@/routing'
import { datePeriodText } from '@/utils/datePeriodText'
import { extractIdFromIri } from '@/utils/extractIdFromIri'
import { formatRecurrenceRule } from '@/utils/formatRecurrenceRule'

import { bookingFocus } from './bookingFocus'
import { bookingRowState, type BookingRowTone } from './bookingRowState'
import type { MyBookingRow } from './types'

const TONE_ACCENT: Record<BookingRowTone, string | undefined> = {
  late: 'orange.400',
  today: 'blue.400',
  request: 'yellow.400',
  neutral: undefined,
  muted: undefined,
}

const HINT_COLOR: Record<BookingRowTone, string> = {
  late: 'orange.fg',
  today: 'blue.fg',
  request: 'yellow.fg',
  neutral: 'fg.muted',
  muted: 'fg.subtle',
}

// The row opens the booking; its controls (selection, actions and their dialogs) must not.
const stop = (event: SyntheticEvent) => event.stopPropagation()
const STOP = {
  onClick: stop,
  onMouseDown: stop,
  onTouchStart: stop,
  onKeyDown: stop,
}

type Props = {
  booking: MyBookingRow
  side: 'owner' | 'applicant'
  selectable?: boolean
  selected?: boolean
  onToggleSelected?: (id: string) => void
  /** Opens the booking beside the list; a modified click still opens its page. */
  onOpenPreview?: (id: string, trigger: HTMLElement) => void
}

/**
 * A booking of "Mes réservations" on one line (a stacked card on mobile): what is lent, to whom,
 * when and where it stands today, with its actions at hand.
 */
export const BookingListRow = ({
  booking,
  side,
  selectable = false,
  selected = false,
  onToggleSelected,
  onOpenPreview,
}: Props) => {
  const { t, i18n } = useTranslation()
  const { generateContextualPath } = useContextualPath()
  const placeholderImage = useImagePlaceholder()

  const material = booking.material
  if (!material) {
    return null
  }
  const focus = bookingFocus(booking)
  const state = bookingRowState(booking, side)
  const totalOccurrences = booking.occurrences?.length ?? 0
  const recurrenceSummary = booking.recurrenceRule
    ? formatRecurrenceRule(
        booking.recurrenceRule as Record<string, unknown>,
        booking.startDate,
        i18n.language,
        t
      )
    : null
  const picture = materialmainPicture(material, placeholderImage)
  const href = generateContextualPath('bookingShow', {
    id: extractIdFromIri(booking.id),
  })
  // The other party: the borrower (or the community borrowing) for a lender, the lender otherwise.
  const counterpart =
    side === 'owner'
      ? {
          circle: booking.circle ?? null,
          user: booking.user ?? null,
        }
      : {
          circle: material.mainOwnershipCircle ?? null,
          user: material.mainOwner ?? null,
        }
  const counterpartName =
    counterpart.circle?.name ?? counterpart.user?.fullname ?? ''
  const viaName =
    side === 'owner' && booking.circle ? booking.user?.fullname : undefined
  const accent = TONE_ACCENT[state.tone]

  return (
    <Box
      position="relative"
      borderWidth="1px"
      borderColor={selected ? 'brand.400' : 'border.muted'}
      borderLeftWidth={accent ? '4px' : '1px'}
      borderLeftColor={accent ?? (selected ? 'brand.400' : 'border.muted')}
      borderRadius="xl"
      bg={selected ? 'brand.subtle' : 'bg.panel'}
      opacity={state.tone === 'muted' ? 0.85 : 1}
      _hover={{ borderColor: 'border.emphasized' }}
      transition="border-color 0.15s"
    >
      {/* Blocks wrap on the space the list really has (the page may have a sidebar). */}
      <Flex
        wrap="wrap"
        columnGap={4}
        rowGap={2}
        align="center"
        px={{ base: 3, md: 4 }}
        py={3}
      >
        {selectable ? (
          <Box
            {...STOP}
            position="relative"
            zIndex={1}
            flexShrink={0}
            p={1}
            m={-1}
          >
            <Checkbox
              aria-label={t('pooling.booking.listView.select', {
                name: material.name,
              })}
              checked={selected}
              onCheckedChange={() => onToggleSelected?.(booking.id)}
            />
          </Box>
        ) : null}

        <HStack gap={3} minW={0} flex="2 1 14rem">
          <Box
            flexShrink={0}
            w={12}
            h={12}
            borderRadius="lg"
            overflow="hidden"
            bg="white"
          >
            <Image
              src={picture}
              alt=""
              w="full"
              h="full"
              {...getMaterialThumbnailImageFitProps(picture)}
            />
          </Box>
          <Box minW={0}>
            {/* The row's link: stretched over the whole row, under its controls. */}
            <Link
              to={href}
              style={{ position: 'static' }}
              data-booking-row={extractIdFromIri(booking.id)}
              aria-haspopup={onOpenPreview ? 'dialog' : undefined}
              onClick={(event: MouseEvent<HTMLAnchorElement>) => {
                if (
                  !onOpenPreview ||
                  event.button !== 0 ||
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey
                ) {
                  return
                }
                event.preventDefault()
                onOpenPreview(booking.id, event.currentTarget)
              }}
            >
              <Text
                fontWeight="semibold"
                lineClamp={1}
                _after={{ content: '""', position: 'absolute', inset: 0 }}
              >
                {material.name}
              </Text>
            </Link>
            <Text fontSize="xs" color="fg.muted">
              {t('pooling.booking.listView.quantity', {
                count: booking.requestedQuantity,
              })}
            </Text>
          </Box>
        </HStack>

        <HStack gap={2} minW={0} flex="1 1 9rem">
          {counterpart.circle ? (
            <CircleLogo circle={counterpart.circle} size="xs" />
          ) : counterpart.user ? (
            <Avatar
              size="xs"
              name={counterpart.user.fullname}
              src={counterpart.user.avatar?.contentUrl ?? undefined}
            />
          ) : null}
          <Box minW={0}>
            <Text fontSize="sm" lineClamp={1}>
              {counterpartName}
            </Text>
            {viaName ? (
              <Text fontSize="xs" color="fg.muted" lineClamp={1}>
                {t('pooling.booking.listView.via', { name: viaName })}
              </Text>
            ) : null}
          </Box>
        </HStack>

        <Box minW={0} flex="1.4 1 10rem">
          <HStack gap={1.5} wrap="wrap">
            <Text fontSize="sm" lineClamp={1}>
              {datePeriodText(focus.startDate, focus.endDate, t, i18n.language)}
            </Text>
            {focus.occurrence && totalOccurrences > 0 ? (
              <Badge
                size="xs"
                colorPalette="brand"
                variant="subtle"
                display="inline-flex"
                alignItems="center"
                gap={1}
                title={recurrenceSummary ?? undefined}
              >
                <LuRepeat size={10} />
                {t('pooling.booking.listView.occurrenceBadge', {
                  position: focus.occurrence.position ?? 1,
                  total: totalOccurrences,
                })}
              </Badge>
            ) : null}
          </HStack>
          {state.hint ? (
            <Text
              fontSize="xs"
              fontWeight={state.tone === 'neutral' ? 'normal' : 'semibold'}
              color={HINT_COLOR[state.tone]}
            >
              {t(`pooling.booking.listView.hint.${state.hint.key}`, {
                count: state.hint.count,
              })}
            </Text>
          ) : null}
        </Box>

        <Stack
          direction={{ base: 'row', md: 'column' }}
          align={{ base: 'center', md: 'flex-end' }}
          gap={{ base: 3, md: 1 }}
          flexShrink={0}
        >
          <HStack gap={1.5}>
            {isGiftOrSale(material.listingType) ? (
              <Badge size="sm" variant="outline">
                {t(
                  `pooling.listingType.${asListingType(material.listingType)}`
                )}
              </Badge>
            ) : null}
            <BookingStatusBadge status={booking.status} size="sm" />
          </HStack>
          {booking.price ? (
            <Text fontSize="sm" color="fg.muted">
              {moneyFormat(booking.price / 100, i18n.language)}
            </Text>
          ) : null}
        </Stack>

        {/* Nos Communs (17 décembre 2026) : un seul bouton, l'étape suivante, et une zone qui
            peut rétrécir et passer à la ligne (avant, les boutons sortaient de l'écran et
            élargissaient toute la page sur téléphone). */}
        <Flex
          {...STOP}
          position="relative"
          zIndex={1}
          align="center"
          justify="flex-end"
          gap={2}
          flex="1 1 auto"
          minW={0}
          maxW="full"
        >
          <Box minW={0} maxW="full">
            <BookingStatusActionButton
              id={booking.id}
              actionBooking={booking}
              listingType={material.listingType}
              primaryOnly
            />
          </Box>
          <Box
            color="fg.subtle"
            display={{ base: 'none', md: 'block' }}
            aria-hidden
          >
            <LuChevronRight />
          </Box>
        </Flex>
      </Flex>
    </Box>
  )
}
