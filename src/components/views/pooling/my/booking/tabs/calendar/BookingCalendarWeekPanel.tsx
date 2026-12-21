import {
  Box,
  Flex,
  Grid,
  HStack,
  IconButton,
  Text,
  VStack,
} from '@chakra-ui/react'
import {
  addWeeks,
  endOfWeek,
  format,
  isSameDay,
  isToday,
  parseISO,
  startOfWeek,
  subWeeks,
} from 'date-fns'
import React, { memo, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu'

import type { MyBookingCalendarTabQuery } from '@/graphql/api/generated'
import { useWeekStartDay } from '@/hooks/useWeekStartDay'
import { dateFnsLocaleByAppLocale } from '@/utils/date'

type CalendarPeriod = NonNullable<
  NonNullable<MyBookingCalendarTabQuery['materialBooking']>['periods']
>[number]

type Props = {
  periods: CalendarPeriod[]
  dayAmplitudeStartHour: number
  dayAmplitudeEndHour: number
  locale: string
}

const CELL_HEIGHT = 32

function extractHourMinute(dateStr: string): {
  hour: number
  minute: number
} | null {
  const timePart = dateStr.includes('T') ? dateStr.split('T')[1] : null
  if (!timePart) return null
  const [h, m] = timePart.split(':').map(Number)
  if (isNaN(h) || isNaN(m)) return null
  return { hour: h, minute: m }
}

function toFractionalHour(hour: number, minute: number): number {
  return hour + minute / 60
}

const BookingCalendarWeekPanelBase = ({
  periods,
  dayAmplitudeStartHour,
  dayAmplitudeEndHour,
  locale,
}: Props) => {
  const { t } = useTranslation()
  const weekStartsOn = useWeekStartDay()
  const dateFnsLocale = dateFnsLocaleByAppLocale(locale)

  const firstPeriod = periods[0]
  const initialWeekStart = useMemo(
    () =>
      startOfWeek(firstPeriod ? parseISO(firstPeriod.startDate) : new Date(), {
        weekStartsOn,
      }),
    [firstPeriod, weekStartsOn]
  )

  const [currentWeekStart, setCurrentWeekStart] =
    useState<Date>(initialWeekStart)

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(currentWeekStart)
      d.setDate(d.getDate() + i)
      return d
    })
  }, [currentWeekStart])

  const amplitude = dayAmplitudeEndHour - dayAmplitudeStartHour
  const hours = useMemo(
    () =>
      Array.from(
        { length: amplitude + 1 },
        (_, i) => dayAmplitudeStartHour + i
      ),
    [dayAmplitudeStartHour, amplitude]
  )

  const gridHeight = amplitude * CELL_HEIGHT

  const weekEnd = endOfWeek(currentWeekStart, { weekStartsOn })
  const weekLabel = `${format(currentWeekStart, 'd MMM', { locale: dateFnsLocale })} – ${format(weekEnd, 'd MMM yyyy', { locale: dateFnsLocale })}`

  const hasCanceled = periods.some((p) => p.status === 'canceled')

  return (
    <VStack
      align="stretch"
      gap={2}
      bg={{ base: 'gray.50', _dark: 'gray.900' }}
      borderWidth="2px"
      borderColor="border.emphasized"
      borderRadius="xl"
      p={3}
    >
      <VStack align="stretch" gap={1}>
        <Text
          fontSize="2xs"
          fontWeight="bold"
          letterSpacing="wider"
          color="fg.muted"
          textTransform="uppercase"
        >
          {t('pooling.booking.show.calendar.weekView.title')}
        </Text>
        <HStack justify="space-between" align="center">
          <Text fontSize="sm" fontWeight="bold">
            {weekLabel}
          </Text>
          <HStack gap={1}>
            <IconButton
              size="xs"
              variant="ghost"
              aria-label={t('global:previous')}
              onClick={() => setCurrentWeekStart((d) => subWeeks(d, 1))}
            >
              <LuChevronLeft />
            </IconButton>
            <IconButton
              size="xs"
              variant="ghost"
              aria-label={t('global:next')}
              onClick={() => setCurrentWeekStart((d) => addWeeks(d, 1))}
            >
              <LuChevronRight />
            </IconButton>
          </HStack>
        </HStack>
      </VStack>

      <Box overflowX="auto">
        <Grid templateColumns={`40px repeat(7, 1fr)`} minW="420px">
          {/* Header row */}
          <Box />
          {weekDays.map((day, idx) => (
            <Flex
              key={idx}
              direction="column"
              align="center"
              pb={1}
              bg={isToday(day) ? 'brand.500/10' : undefined}
              borderRadius="md"
            >
              <Text
                fontSize="2xs"
                fontWeight="semibold"
                color="fg.muted"
                textTransform="uppercase"
              >
                {format(day, 'EEEEE', { locale: dateFnsLocale })}
              </Text>
              <Text
                fontSize="xs"
                fontWeight={isToday(day) ? 'bold' : 'medium'}
                color={isToday(day) ? 'brand.500' : 'fg'}
              >
                {format(day, 'd', { locale: dateFnsLocale })}
              </Text>
            </Flex>
          ))}

          {/* Hour labels + day columns */}
          <Box position="relative" h={`${gridHeight}px`}>
            {hours.map((h, i) => (
              <Box
                key={h}
                position="absolute"
                top={`${i * CELL_HEIGHT}px`}
                right={0}
                pr={1}
              >
                <Text fontSize="2xs" color="fg.muted">
                  {h}h
                </Text>
              </Box>
            ))}
          </Box>

          {weekDays.map((day, dayIdx) => (
            <Box
              key={dayIdx}
              position="relative"
              h={`${gridHeight}px`}
              borderLeftWidth="1px"
              borderColor="border.subtle"
              bg={isToday(day) ? 'brand.500/5' : undefined}
            >
              {/* Hour grid lines */}
              {hours.map((_, i) => (
                <Box
                  key={i}
                  position="absolute"
                  top={`${i * CELL_HEIGHT}px`}
                  left={0}
                  right={0}
                  borderTopWidth="1px"
                  borderColor="border.subtle"
                  borderStyle={i === 0 ? 'solid' : 'dashed'}
                  opacity={0.5}
                />
              ))}

              {/* Slots */}
              {periods
                .filter((p) => {
                  const pDay = parseISO(p.startDate.split('T')[0])
                  return isSameDay(pDay, day)
                })
                .map((period) => {
                  const start = extractHourMinute(period.startDate)
                  const end = extractHourMinute(period.endDate)
                  if (!start || !end) return null

                  const startFrac = toFractionalHour(start.hour, start.minute)
                  const endFrac = toFractionalHour(end.hour, end.minute)
                  const topPct =
                    ((startFrac - dayAmplitudeStartHour) / amplitude) * 100
                  const heightPct = ((endFrac - startFrac) / amplitude) * 100

                  const isCanceled = period.status === 'canceled'

                  const slotLabel = `${String(start.hour).padStart(2, '0')}h-${String(end.hour).padStart(2, '0')}h`

                  return (
                    <Flex
                      key={period.id}
                      position="absolute"
                      top={`${topPct}%`}
                      left="2px"
                      right="2px"
                      height={`${heightPct}%`}
                      borderRadius="md"
                      bg={isCanceled ? 'gray.500/30' : 'brand.400'}
                      color={isCanceled ? 'fg.muted' : 'gray.900'}
                      align="center"
                      justify="center"
                      overflow="hidden"
                      opacity={isCanceled ? 0.6 : 1}
                      textDecoration={isCanceled ? 'line-through' : undefined}
                    >
                      <Text
                        fontSize="2xs"
                        fontWeight="bold"
                        textAlign="center"
                        lineHeight="1.2"
                        px={1}
                      >
                        {slotLabel}
                      </Text>
                    </Flex>
                  )
                })}
            </Box>
          ))}
        </Grid>
      </Box>

      {/* Legend */}
      <HStack gap={4} flexWrap="wrap">
        <HStack gap={1.5}>
          <Box w={3} h={3} borderRadius="sm" bg="brand.400" flexShrink={0} />
          <Text fontSize="xs" color="fg.muted">
            {t('pooling.booking.show.calendar.legendActive')}
          </Text>
        </HStack>
        {hasCanceled && (
          <HStack gap={1.5}>
            <Box
              w={3}
              h={3}
              borderRadius="sm"
              bg="gray.500/30"
              flexShrink={0}
            />
            <Text fontSize="xs" color="fg.muted">
              {t('pooling.booking.show.calendar.legendCanceled')}
            </Text>
          </HStack>
        )}
        <HStack gap={1.5}>
          <Box
            w={3}
            h={3}
            borderRadius="sm"
            borderWidth="1px"
            borderColor="brand.400"
            bg="transparent"
            flexShrink={0}
          />
          <Text fontSize="xs" color="fg.muted">
            {t('pooling.booking.show.calendar.legendToday')}
          </Text>
        </HStack>
      </HStack>
    </VStack>
  )
}

export const BookingCalendarWeekPanel = memo(BookingCalendarWeekPanelBase)
