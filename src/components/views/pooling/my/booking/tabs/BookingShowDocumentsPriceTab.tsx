import { Box, Flex, Text } from '@chakra-ui/react'
import React, { memo, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useColorModeValue } from '@/components/ui/color-mode'
import { BookingDocumentsSection } from '@/components/views/pooling/my/booking/document/BookingDocumentsSection'
import type { BookingForDocuments } from '@/components/views/pooling/my/booking/document/types'
import { PriceBreakdownBlock } from '@/components/views/pooling/my/booking/PriceBreakdownBlock'
import { computeBookingPriceBreakdown } from '@/domain/booking/computeBookingPriceBreakdown'
import { asListingType, isGiftOrSale } from '@/nosCommuns/listingType'
import type { LabelBooking } from '@/domain/labels/bookingLabelSpecUtils'
import type { MyBookingDocumentsPriceTabQuery } from '@/graphql/api/generated'

type Booking = NonNullable<MyBookingDocumentsPriceTabQuery['materialBooking']>
type BookingBreakdownPayload = Pick<
  NonNullable<MyBookingDocumentsPriceTabQuery['materialBooking']>,
  'counterProposalPreviousPriceInEuros' | 'availablePeriods'
> & { requestedQuantity?: number | null }

type BookingShowDocumentsPriceTabProps = {
  booking: Booking
  bookingStatus: string
  requestedQuantity: number
  bookingIri: string
  isOwner: boolean
  isFree: boolean
  canProposeNewPrice: boolean
  onEditPrice: () => void
  /** Nos Communs (chantier 6) : « gift » ou « sale » remplace le détail du prix par une phrase. */
  listingType?: string | null
  /** Base booking fields feeding the printable QR label. */
  labelBooking: LabelBooking
  counterpartName: string
  locale: string
}

const BookingShowDocumentsPriceTabBase = ({
  booking,
  bookingStatus,
  requestedQuantity,
  bookingIri,
  isOwner,
  canProposeNewPrice,
  onEditPrice,
  labelBooking,
  counterpartName,
  locale,
  listingType,
}: BookingShowDocumentsPriceTabProps) => {
  const bgCard = useColorModeValue('white', 'gray.900')
  const iframeBg = useColorModeValue('gray.50', 'gray.800')
  const { t, i18n } = useTranslation()

  const breakdown = useMemo(
    () =>
      computeBookingPriceBreakdown({
        allPeriods: booking.periods,
        bookingOptions: booking.bookingOptions,
        t,
        language: i18n.language,
      }),
    [booking.periods, booking.bookingOptions, t, i18n.language]
  )

  const bookingForDocuments = useMemo(
    () =>
      ({ ...booking, status: bookingStatus }) as unknown as BookingForDocuments,
    [booking, bookingStatus]
  )

  const bookingForPrice = useMemo(
    () =>
      ({ ...booking, requestedQuantity }) as unknown as BookingBreakdownPayload,
    [booking, requestedQuantity]
  )

  return (
    <Flex
      direction={{ base: 'column', lg: 'row' }}
      gap={6}
      align={{ base: 'stretch', lg: 'flex-start' }}
    >
      <Box flex={1} minW={0}>
        <BookingDocumentsSection
          booking={bookingForDocuments}
          isOwner={isOwner}
          bookingIri={bookingIri}
          bgCard={bgCard}
          iframeBg={iframeBg}
          labelBooking={labelBooking}
          counterpartName={counterpartName}
          locale={locale}
        />
      </Box>

      {isGiftOrSale(listingType) && (
        <Box
          borderWidth="1px"
          borderColor="border.muted"
          borderRadius="2xl"
          p={5}
        >
          <Text fontSize="sm">
            {t(
              `pooling.listingType.bookingPrice.${asListingType(listingType)}`
            )}
          </Text>
        </Box>
      )}
      {!isGiftOrSale(listingType) &&
        booking.periods &&
        booking.periods.length > 0 && (
          <Box
            flex={1}
            minW={0}
            bg="bg.panel"
            borderWidth="2px"
            borderRadius="2xl"
            p={5}
          >
            <PriceBreakdownBlock
              bookingPeriods={breakdown.activePeriods}
              optionLines={breakdown.optionLines}
              totalPriceInEuros={(booking.price ?? 0) / 100}
              canProposeNewPrice={canProposeNewPrice}
              onEditPrice={onEditPrice}
              booking={bookingForPrice}
            />
          </Box>
        )}
    </Flex>
  )
}

export const BookingShowDocumentsPriceTab = memo(
  BookingShowDocumentsPriceTabBase
)
