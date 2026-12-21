import { Box, Flex, HStack, Text, VStack } from '@chakra-ui/react'
import {
  differenceInCalendarDays,
  differenceInMinutes,
  format,
  isSameDay,
  isSameYear,
  parseISO,
} from 'date-fns'
import React, { memo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCalendar, LuClock } from 'react-icons/lu'

import type { MyBookingCalendarTabQuery } from '@/graphql/api/generated'
import { dateFnsLocaleByAppLocale } from '@/utils/date'
import { moneyFormat } from '@/utils/money'

type CalendarPeriod = NonNullable<
  NonNullable<MyBookingCalendarTabQuery['materialBooking']>['periods']
>[number]

type Props = {
  period: CalendarPeriod
  totalPriceInEuros: number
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

function formatDateRange(
  startDate: string,
  endDate: string,
  dateFnsLocale: ReturnType<typeof dateFnsLocaleByAppLocale>
): string {
  // Nos Communs : on lit la date telle qu'elle est écrite (sans fuseau), comme le nombre de
  // jours et l'en-tête. Sinon « 17 à 23 h 59 UTC » devenait « vendredi 18 » à Paris.
  const start = parseISO(startDate.split('T')[0])
  const end = parseISO(endDate.split('T')[0])
  if (isSameDay(start, end)) {
    return format(start, 'EEEE d MMMM yyyy', { locale: dateFnsLocale })
  }
  if (isSameYear(start, end)) {
    return `${format(start, 'EEEE d MMMM', { locale: dateFnsLocale })} – ${format(end, 'EEEE d MMMM yyyy', { locale: dateFnsLocale })}`
  }
  return `${format(start, 'EEEE d MMMM yyyy', { locale: dateFnsLocale })} – ${format(end, 'EEEE d MMMM yyyy', { locale: dateFnsLocale })}`
}

const BookingCalendarSinglePeriodCardBase = ({
  period,
  totalPriceInEuros,
  locale,
}: Props) => {
  const { t } = useTranslation()
  const dateFnsLocale = dateFnsLocaleByAppLocale(locale)

  const startDate = parseISO(period.startDate)
  const endDate = parseISO(period.endDate)
  const dateRangeLabel = formatDateRange(
    period.startDate,
    period.endDate,
    dateFnsLocale
  )

  const startTime = extractTime(period.startDate)
  const endTime = extractTime(period.endDate)
  const hasTime = Boolean(startTime && endTime)

  const durationMin = hasTime ? differenceInMinutes(endDate, startDate) : null
  const durationLabel =
    durationMin !== null
      ? durationMin >= 60
        ? `${Math.floor(durationMin / 60)}h${durationMin % 60 > 0 ? String(durationMin % 60).padStart(2, '0') : ''}`
        : `${durationMin}min`
      : null

  const dayCount =
    differenceInCalendarDays(
      parseISO(period.endDate.split('T')[0]),
      parseISO(period.startDate.split('T')[0])
    ) + 1

  return (
    <VStack
      align="stretch"
      gap={3}
      bg={{ base: 'gray.50', _dark: 'gray.900' }}
      borderWidth="2px"
      borderColor="border.emphasized"
      borderRadius="xl"
      p={4}
    >
      <HStack justify="space-between" align="flex-start">
        <HStack gap={3} align="flex-start">
          <Flex
            w={9}
            h={9}
            borderRadius="lg"
            bg="teal.500/20"
            color="teal.500"
            align="center"
            justify="center"
            flexShrink={0}
          >
            <LuCalendar size={16} />
          </Flex>
          <Text fontSize="sm" fontWeight="bold" alignSelf="center">
            {t('pooling.booking.show.calendar.singlePeriod.title')}
          </Text>
        </HStack>
        {totalPriceInEuros > 0 && (
          <Text fontSize="md" fontWeight="bold" flexShrink={0}>
            {moneyFormat(totalPriceInEuros, locale)}
          </Text>
        )}
      </HStack>

      <Box
        borderWidth="1px"
        borderLeftWidth="3px"
        borderColor="border.subtle"
        borderLeftColor="brand.400"
        borderRadius="lg"
        p={3}
        bg={{ base: 'white', _dark: 'gray.800' }}
      >
        <Text
          fontSize="sm"
          fontWeight="semibold"
          css={{ '&::first-letter': { textTransform: 'uppercase' } }}
        >
          {dateRangeLabel}
        </Text>
        <HStack gap={3} mt={1} flexWrap="wrap">
          {hasTime && startTime && endTime && (
            <HStack gap={1}>
              <LuClock size={12} color="var(--chakra-colors-fg-muted)" />
              <Text fontSize="xs" color="fg.muted">
                {startTime} – {endTime}
                {durationLabel && ` · ${durationLabel}`}
              </Text>
            </HStack>
          )}
          <HStack gap={1}>
            <LuCalendar size={12} color="var(--chakra-colors-fg-muted)" />
            <Text fontSize="xs" color="fg.muted">
              {t('pooling.booking.show.calendar.singlePeriod.dayCount', {
                count: dayCount,
              })}
            </Text>
          </HStack>
        </HStack>
      </Box>
    </VStack>
  )
}

export const BookingCalendarSinglePeriodCard = memo(
  BookingCalendarSinglePeriodCardBase
)
