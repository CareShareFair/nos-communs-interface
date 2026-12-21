import {
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  Text,
  VStack,
} from '@chakra-ui/react'
import { format, parseISO } from 'date-fns'
import React, { memo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuX } from 'react-icons/lu'

import { Tooltip } from '@/components/ui/tooltip'
import type { MyBookingCalendarTabQuery } from '@/graphql/api/generated'
import { dateFnsLocaleByAppLocale } from '@/utils/date'

type CalendarPeriod = NonNullable<
  NonNullable<MyBookingCalendarTabQuery['materialBooking']>['periods']
>[number]

type Props = {
  period: CalendarPeriod
  index: number
  total: number
  canRestore: boolean
  restoreDisabled: boolean
  onRestore: (id: string) => void
  loading: boolean
  locale: string
}

const BookingCalendarCanceledRowBase = ({
  period,
  index,
  total,
  canRestore,
  restoreDisabled,
  onRestore,
  loading,
  locale,
}: Props) => {
  const { t } = useTranslation()
  const dateFnsLocale = dateFnsLocaleByAppLocale(locale)

  const startDate = parseISO(period.startDate)

  const dayNumber = format(startDate, 'd')
  const monthAbbr = format(startDate, 'MMM', { locale: dateFnsLocale }).replace(
    '.',
    ''
  )
  const dayName = format(startDate, 'EEEE d MMMM', { locale: dateFnsLocale })

  return (
    <HStack
      gap={3}
      p={3}
      bg="bg.canvas"
      borderRadius="lg"
      borderWidth="1px"
      borderColor="border.subtle"
      opacity={0.75}
      align="flex-start"
    >
      <Flex
        direction="column"
        align="center"
        justify="center"
        w={10}
        minW={10}
        h={10}
        borderRadius="lg"
        bg="red.500/15"
        color="red.600"
        _dark={{ color: 'red.300', bg: 'red.500/20' }}
        flexShrink={0}
      >
        <Text fontSize="sm" fontWeight="bold" lineHeight="1">
          {dayNumber}
        </Text>
        <Text
          fontSize="2xs"
          fontWeight="medium"
          lineHeight="1"
          textTransform="uppercase"
        >
          {monthAbbr}
        </Text>
      </Flex>

      <VStack align="stretch" gap={0.5} flex={1} minW={0}>
        <HStack gap={2} flexWrap="wrap">
          <Text
            fontSize="sm"
            fontWeight="semibold"
            textTransform="capitalize"
            textDecoration="line-through"
            color="fg.muted"
          >
            {dayName}
          </Text>
          <Text fontSize="xs" color="fg.muted" fontWeight="medium">
            {t('pooling.booking.show.calendar.creneauCounter', {
              index,
              total,
            })}
          </Text>
        </HStack>

        {period.canceledBy?.fullname && (
          <Text fontSize="xs" color="fg.muted">
            {t('pooling.booking.show.calendar.canceledBy', {
              name: period.canceledBy.fullname,
            })}
            {period.canceledReason && ` · ${period.canceledReason}`}
          </Text>
        )}
      </VStack>

      <HStack gap={2} flexShrink={0} align="center">
        <Badge
          size="sm"
          colorPalette="red"
          variant="subtle"
          display="flex"
          alignItems="center"
          gap={1}
        >
          <LuX size={10} />
          {t('pooling.booking.show.calendar.canceledStatus')}
        </Badge>
        {canRestore && (
          <Tooltip
            content={t(
              'pooling.booking.show.calendar.period.restoreDisabledTooltip'
            )}
            disabled={!restoreDisabled}
          >
            <Button
              size="xs"
              variant="ghost"
              colorPalette="teal"
              onClick={() => !restoreDisabled && onRestore(period.id)}
              loading={loading}
              disabled={restoreDisabled}
            >
              {t('pooling.booking.show.calendar.restoreAction')}
            </Button>
          </Tooltip>
        )}
      </HStack>
    </HStack>
  )
}

export const BookingCalendarCanceledRow = memo(BookingCalendarCanceledRowBase)
