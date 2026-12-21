import {
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  Text,
  VStack,
} from '@chakra-ui/react'
import { differenceInMinutes, format, parseISO } from 'date-fns'
import React, { memo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCheck } from 'react-icons/lu'

import type { MyBookingCalendarTabQuery } from '@/graphql/api/generated'
import { dateFnsLocaleByAppLocale } from '@/utils/date'

type CalendarPeriod = NonNullable<
  NonNullable<MyBookingCalendarTabQuery['materialBooking']>['periods']
>[number]

type CalendarOccurrence = NonNullable<
  NonNullable<MyBookingCalendarTabQuery['materialBooking']>['occurrences']
>[number]

type Props = {
  period: CalendarPeriod
  occurrence?: CalendarOccurrence
  index: number
  total: number
  canCancel: boolean
  canHandover?: boolean
  onCancel: (id: string) => void
  onPickUp?: (occurrenceId: string) => void
  onReturn?: (occurrenceId: string) => void
  loading: boolean
  locale: string
}

function extractTime(dateStr: string | null | undefined): string | null {
  if (!dateStr) return null
  const timePart = dateStr.includes('T') ? dateStr.split('T')[1] : null
  if (!timePart) return null
  const [h, m] = timePart.split(':')
  if (!h || !m) return null
  if (h === '00' && m === '00') return null
  return `${h.padStart(2, '0')}:${m.padStart(2, '0')}`
}

const BookingCalendarPeriodRowBase = ({
  period,
  occurrence,
  index,
  total,
  canCancel,
  canHandover = false,
  onCancel,
  onPickUp,
  onReturn,
  loading,
  locale,
}: Props) => {
  const { t } = useTranslation()
  const dateFnsLocale = dateFnsLocaleByAppLocale(locale)

  const startDate = parseISO(period.startDate)
  const endDate = parseISO(period.endDate)

  const dayNumber = format(startDate, 'd')
  const monthAbbr = format(startDate, 'MMM', { locale: dateFnsLocale }).replace(
    '.',
    ''
  )
  const dayName = format(startDate, 'EEEE d MMMM', { locale: dateFnsLocale })

  const startTime = extractTime(period.startDate)
  const endTime = extractTime(period.endDate)

  const durationMin =
    startTime && endTime ? differenceInMinutes(endDate, startDate) : null
  const durationLabel =
    durationMin !== null
      ? durationMin >= 60
        ? `${Math.floor(durationMin / 60)}h${durationMin % 60 > 0 ? String(durationMin % 60).padStart(2, '0') : ''}`
        : `${durationMin}min`
      : null

  return (
    <HStack
      gap={3}
      p={3}
      bg="bg.canvas"
      borderRadius="lg"
      borderWidth="1px"
      borderColor="border.subtle"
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
        bg="teal.500/15"
        color="teal.600"
        _dark={{ color: 'teal.300', bg: 'teal.500/20' }}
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
          <Text fontSize="sm" fontWeight="semibold" textTransform="capitalize">
            {dayName}
          </Text>
          <Text fontSize="xs" color="fg.muted" fontWeight="medium">
            {t('pooling.booking.show.calendar.creneauCounter', {
              index,
              total,
            })}
          </Text>
        </HStack>

        {startTime && endTime && (
          <Text fontSize="xs" color="fg.muted">
            {startTime} → {endTime}
            {durationLabel && ` · ${durationLabel}`}
          </Text>
        )}
      </VStack>

      <HStack gap={2} flexShrink={0} align="center">
        {occurrence?.returnedAt ? (
          <Badge
            size="sm"
            colorPalette="green"
            variant="subtle"
            display="flex"
            alignItems="center"
            gap={1}
          >
            <LuCheck size={10} />
            {t('pooling.booking.show.calendar.statusReturned')}
          </Badge>
        ) : occurrence?.pickedUpAt ? (
          <Badge
            size="sm"
            colorPalette="blue"
            variant="subtle"
            display="flex"
            alignItems="center"
            gap={1}
          >
            <LuCheck size={10} />
            {t('pooling.booking.show.calendar.statusPickedUp')}
          </Badge>
        ) : (
          <Badge
            size="sm"
            colorPalette="teal"
            variant="subtle"
            display="flex"
            alignItems="center"
            gap={1}
          >
            <LuCheck size={10} />
            {t('pooling.booking.show.calendar.statusConfirmed')}
          </Badge>
        )}
        {canHandover && occurrence && !occurrence.returnedAt ? (
          occurrence.pickedUpAt ? (
            onReturn ? (
              <Button
                size="xs"
                variant="outline"
                colorPalette="green"
                onClick={() => onReturn(occurrence.id)}
                loading={loading}
              >
                {t('pooling.booking.action', { context: 'return' })}
              </Button>
            ) : null
          ) : onPickUp ? (
            <Button
              size="xs"
              variant="outline"
              colorPalette="green"
              onClick={() => onPickUp(occurrence.id)}
              loading={loading}
            >
              {t('pooling.booking.action_pick_up')}
            </Button>
          ) : null
        ) : null}
        {canCancel && !occurrence?.pickedUpAt && !occurrence?.returnedAt && (
          <Button
            size="xs"
            variant="ghost"
            colorPalette="red"
            onClick={() => onCancel(period.id)}
            loading={loading}
          >
            {t('pooling.booking.show.calendar.cancelAction')}
          </Button>
        )}
      </HStack>
    </HStack>
  )
}

export const BookingCalendarPeriodRow = memo(BookingCalendarPeriodRowBase)
