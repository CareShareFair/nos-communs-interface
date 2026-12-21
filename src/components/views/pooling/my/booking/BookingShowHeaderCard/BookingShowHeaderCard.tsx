import {
  Badge,
  Box,
  Flex,
  HStack,
  Image,
  Separator,
  Text,
} from '@chakra-ui/react'
import {
  getMaterialThumbnailContainerProps,
  getMaterialThumbnailImageFitProps,
  materialmainPicture,
  useImagePlaceholder,
  useImagePlaceholderBackdropGradient,
} from '@utils/image'
import React, { memo, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPiggyBank } from 'react-icons/lu'

import { BookingStatusActionButton } from '@/components/atoms/Button/material/booking/BookingStatusActionButton'
import { BookingStatusBadge } from '@/components/molecules/Booking/BookingStatusBadge'
import { Button } from '@/components/ui/button'
import {
  BookingShowMaterialPartiesCard,
  extractPartiesFromBooking,
} from '@/components/views/pooling/my/booking/BookingShowMaterialPartiesCard'
import type { MyBookingBaseQuery } from '@/graphql/api/generated'
import { useContextualPath } from '@/hooks/useContextualPath'
import { OuRecupererObjet } from '@/nosCommuns/OuRecupererObjet'
import { Link } from '@/routing'

import { BookingPickUpNote } from './BookingPickUpNote'
import { BookingShowHeaderKeyFacts } from './BookingShowHeaderKeyFacts'
import { BookingShowStateBanner } from './BookingShowStateBanner'
import { useBookingVariantHeaderState } from './useBookingVariantHeaderState'

type Booking = NonNullable<MyBookingBaseQuery['materialBooking']>

type BookingShowHeaderCardProps = {
  booking: Booking
  isOwner: boolean
  side: 'owner' | 'applicant'
  counterpartName: string
  totalPriceInEuros: number
  hasDiscount: boolean
  canProposeNewPrice: boolean
  onEditPrice: () => void
  locale: string
  contextOwnerIri?: string | null
}

const BookingShowHeaderCardBase = ({
  booking,
  isOwner,
  side,
  counterpartName,
  totalPriceInEuros,
  hasDiscount,
  canProposeNewPrice,
  onEditPrice,
  locale,
  contextOwnerIri,
}: BookingShowHeaderCardProps) => {
  const { t } = useTranslation()
  const { generateContextualPath } = useContextualPath()
  const placeholderImage = useImagePlaceholder()
  const placeholderBackdrop = useImagePlaceholderBackdropGradient()

  const isRecurring = Boolean(booking.recurrenceRule)

  const occurrenceCount = (() => {
    const rule = booking.recurrenceRule as Record<string, unknown> | null
    if (!rule) return undefined
    return typeof rule.occurrenceCount === 'number'
      ? rule.occurrenceCount
      : undefined
  })()

  const isCanceled =
    booking.status === 'canceled' || booking.status === 'rejected'
  const statusTransitionAvailables = Array.isArray(
    booking.statusTransitionAvailables
  )
    ? (booking.statusTransitionAvailables as string[])
    : []

  const isCounterProposal = booking.status === 'counter_proposal'
  // The borrower answers an owner's adjustment from here: accept or cancel.
  const isBorrower = side === 'applicant'
  const showStatusActions = isOwner || (isBorrower && isCounterProposal)

  const { variantCount, blockedActions, bannerLines, borrowerAcceptBlocked } =
    useBookingVariantHeaderState({
      variantLines: booking.variantLines,
      status: booking.status,
      isOwner,
      isBorrower,
    })

  const thumbSrc = useMemo(() => {
    if (!booking.material) return placeholderImage
    return (
      materialmainPicture(
        booking.material as Parameters<typeof materialmainPicture>[0],
        placeholderImage
      ) || placeholderImage
    )
  }, [booking.material, placeholderImage])

  const containerProps = getMaterialThumbnailContainerProps(
    thumbSrc,
    placeholderBackdrop
  )
  const imageFitProps = getMaterialThumbnailImageFitProps(thumbSrc)

  const { borrower, lender } = useMemo(
    () => extractPartiesFromBooking(booking, contextOwnerIri),
    [booking, contextOwnerIri]
  )

  const brandModel = [booking.material?.brand, booking.material?.model]
    .filter(Boolean)
    .join(' · ')

  return (
    <Box
      bg="bg.panel"
      borderWidth="2px"
      borderRadius="2xl"
      p={{ base: 5, md: 8 }}
      mb={6}
    >
      <Flex
        direction={{ base: 'column', md: 'row' }}
        justify="space-between"
        align={{ base: 'stretch', md: 'flex-start' }}
        gap={4}
        // Nos Communs patch (14 December 2026): no wrapping in a column on a phone; a
        // wrapped column takes the width of its widest content and overflowed the screen.
        wrap={{ base: 'nowrap', md: 'wrap' }}
      >
        {/* Left: thumbnail + title; the actions go below it rather than squeeze it */}
        <HStack
          gap={4}
          align="flex-start"
          flex={1}
          minW={{ base: 0, md: '18rem' }}
        >
          <Box
            w="100px"
            h="100px"
            flexShrink={0}
            borderRadius="xl"
            overflow="hidden"
            borderWidth="1px"
            borderColor="border.muted"
            {...containerProps}
          >
            <Image
              src={thumbSrc}
              alt={booking.material?.name ?? ''}
              w="full"
              h="full"
              {...imageFitProps}
            />
          </Box>
          <Box minW={0} flex={1}>
            <HStack gap={2} mb={2} wrap="wrap">
              <BookingStatusBadge
                status={booking.status}
                px={3}
                py={1}
                fontSize="xs"
                fontWeight="bold"
                textTransform="uppercase"
                letterSpacing="wider"
              />
              {/* Nos Communs patch (13 December 2026): a long reference is cut with « … »
                  instead of widening the whole page on a phone. */}
              {booking.slug && (
                <Badge
                  variant="outline"
                  colorPalette="gray"
                  borderRadius="full"
                  px={2}
                  py={1}
                  fontSize="xs"
                  maxW="full"
                  minW={0}
                  title={`#${booking.slug}`}
                >
                  <Text as="span" truncate>
                    #{booking.slug}
                  </Text>
                </Badge>
              )}
            </HStack>
            {booking.material?.slug ? (
              <Link
                to={generateContextualPath('materialShow', {
                  materialSlug: booking.material.slug,
                })}
              >
                <Text
                  fontSize={{ base: '2xl', md: '3xl' }}
                  fontWeight="bold"
                  letterSpacing="tight"
                  lineHeight="1.1"
                  mb={0.5}
                  overflowWrap="anywhere"
                  _hover={{ textDecoration: 'underline' }}
                >
                  {booking.material.name}
                </Text>
              </Link>
            ) : (
              <Text
                fontSize={{ base: '2xl', md: '3xl' }}
                fontWeight="bold"
                letterSpacing="tight"
                lineHeight="1.1"
                mb={0.5}
                overflowWrap="anywhere"
              >
                {booking.material?.name}
              </Text>
            )}
            {brandModel && (
              <Text fontSize="sm" color="fg.muted">
                {brandModel}
              </Text>
            )}
            <Text fontSize="sm" color="fg.muted" mt={0.5}>
              {t('pooling.booking.show.header.withCounterpart', {
                name: counterpartName,
              })}
            </Text>
          </Box>
        </HStack>

        {/* Right: action buttons */}
        <HStack gap={2} flexShrink={0} alignSelf="center" wrap="wrap">
          {isOwner && canProposeNewPrice && (
            <Button
              variant="outline"
              colorPalette="brand"
              size="xs"
              onClick={onEditPrice}
            >
              <LuPiggyBank />
              {t('pooling.booking.counterProposal.proposeNewPrice', {
                defaultValue: 'Proposer un autre prix',
              })}
            </Button>
          )}
          {showStatusActions &&
            (statusTransitionAvailables.length > 0 ||
              blockedActions.length > 0) && (
              <BookingStatusActionButton
                id={booking.id}
                blockedActions={blockedActions}
                listingType={booking.material?.listingType}
              />
            )}
        </HStack>
      </Flex>

      {isCanceled && <BookingShowStateBanner status={booking.status} />}
      {isCounterProposal && isBorrower && (
        <BookingShowStateBanner
          status={booking.status}
          variantLines={bannerLines}
          acceptBlocked={borrowerAcceptBlocked}
          locale={locale}
          totalPriceInEuros={totalPriceInEuros}
        />
      )}

      <BookingShowHeaderKeyFacts
        startDate={booking.startDate}
        endDate={booking.endDate}
        isRecurring={isRecurring}
        occurrenceCount={occurrenceCount}
        requestedQuantity={booking.requestedQuantity}
        variantCount={variantCount}
        maxRequestedQuantity={booking.maxRequestedQuantityForPeriod}
        totalPriceInEuros={totalPriceInEuros}
        hasDiscount={hasDiscount}
        locale={locale}
      />
      <BookingPickUpNote
        bookingId={booking.id}
        status={booking.status}
        pickedUpAt={booking.pickedUpAt}
        pickedUpByName={booking.pickedUpBy?.fullname}
        isOwner={isOwner}
        locale={locale}
      />
      {/* Nos Communs : lieu de retrait, réservation confirmée seulement. */}
      <OuRecupererObjet bookingId={booking.id} status={booking.status} />

      <Separator my={5} />

      <BookingShowMaterialPartiesCard
        borrower={borrower}
        lender={lender}
        isOwner={isOwner}
      />
    </Box>
  )
}

export const BookingShowHeaderCard = memo(BookingShowHeaderCardBase)
