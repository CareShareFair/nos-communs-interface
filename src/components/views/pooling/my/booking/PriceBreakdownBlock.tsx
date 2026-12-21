import {
  Box,
  Button,
  Flex,
  HStack,
  Separator,
  Text,
  VStack,
} from '@chakra-ui/react'
import { moneyFormat } from '@utils/money'
import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPiggyBank } from 'react-icons/lu'

import { PeriodBreakdown } from '@/components/molecules/Booking/PeriodBreakdown'
import { PriceGrid } from '@/components/molecules/Booking/PriceGrid'
import {
  AvailablePeriod,
  BookingOptionBreakdownLine,
  BookingPeriod,
} from '@/domain/booking/types'
import type { MyBookingDocumentsPriceTabQuery } from '@/graphql/api/generated'

type BookingBreakdownPayload = Pick<
  NonNullable<MyBookingDocumentsPriceTabQuery['materialBooking']>,
  'counterProposalPreviousPriceInEuros' | 'availablePeriods'
> & { requestedQuantity?: number | null }

type PriceBreakdownBlockProps = {
  bookingPeriods: BookingPeriod[]
  optionLines: BookingOptionBreakdownLine[]
  totalPriceInEuros: number
  canProposeNewPrice: boolean
  onEditPrice: () => void
  booking: BookingBreakdownPayload
}

export const PriceBreakdownBlock = ({
  bookingPeriods,
  optionLines,
  totalPriceInEuros,
  canProposeNewPrice,
  onEditPrice,
  booking,
}: PriceBreakdownBlockProps) => {
  const { t, i18n } = useTranslation()
  const locale = i18n.language

  const discountAmount = useMemo(() => {
    if (
      booking.counterProposalPreviousPriceInEuros != null &&
      booking.counterProposalPreviousPriceInEuros > totalPriceInEuros
    ) {
      return booking.counterProposalPreviousPriceInEuros - totalPriceInEuros
    }
    return 0
  }, [booking.counterProposalPreviousPriceInEuros, totalPriceInEuros])

  if (bookingPeriods.length === 0) {
    return null
  }

  return (
    <Box>
      <HStack gap={3} mb={4}>
        <Flex
          w={10}
          h={10}
          borderRadius="xl"
          bg="purple.500/20"
          color="brand.fg"
          align="center"
          justify="center"
          flexShrink={0}
        >
          <LuPiggyBank size={20} />
        </Flex>
        <Text fontSize="md" fontWeight="bold" flex={1}>
          {t('pooling.booking.show.overview.priceDetail')}
        </Text>
      </HStack>

      <HStack align="baseline" gap={2} mb={4}>
        <Text fontWeight="extrabold" fontSize="3xl">
          {moneyFormat(totalPriceInEuros, locale)}
        </Text>
        {booking.counterProposalPreviousPriceInEuros != null && (
          <Text fontSize="md" color="fg.muted" textDecoration="line-through">
            {moneyFormat(booking.counterProposalPreviousPriceInEuros, locale)}
          </Text>
        )}
      </HStack>

      <VStack align="stretch" gap={1} mb={4}>
        <PeriodBreakdown
          periods={bookingPeriods}
          totalPriceInEuros={totalPriceInEuros}
          loading={false}
          showDetails
          hideHeader
          bookingQuantity={booking.requestedQuantity ?? 1}
          optionLines={optionLines}
        />
        {discountAmount > 0 && (
          <HStack justify="space-between" align="flex-start" color="green.600">
            <Text fontSize="sm" flex={1} mr={2}>
              {t('pooling.booking.breakdown.discount')}
            </Text>
            <Text fontSize="sm" fontWeight="semibold" flexShrink={0}>
              -{moneyFormat(discountAmount, locale)}
            </Text>
          </HStack>
        )}
        <Separator my={2} />
        <HStack justify="space-between">
          <Text fontSize="sm" fontWeight="bold">
            {t('pooling.booking.breakdown.total', { defaultValue: 'Total' })}
          </Text>
          <Text fontSize="sm" fontWeight="extrabold">
            {moneyFormat(totalPriceInEuros, locale)}
          </Text>
        </HStack>
      </VStack>

      {canProposeNewPrice && (
        <Button
          onClick={onEditPrice}
          variant="outline"
          colorPalette="gray"
          borderRadius="full"
          width="100%"
          mt={2}
          mb={4}
        >
          <LuPiggyBank />
          {t('pooling.booking.counterProposal.proposeNewPrice')}
        </Button>
      )}

      {booking.availablePeriods && (
        <Box mt={4}>
          <PriceGrid
            availablePeriods={booking.availablePeriods as AvailablePeriod[]}
            compact
          />
        </Box>
      )}
    </Box>
  )
}
