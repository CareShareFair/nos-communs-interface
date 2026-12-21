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
import React, { memo, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCheck, LuX } from 'react-icons/lu'

import { Tooltip } from '@/components/ui/tooltip'
import type { MyBookingCalendarTabQuery } from '@/graphql/api/generated'
import { RentalPeriodType } from '@/graphql/api/generated'
import { dateFnsLocaleByAppLocale } from '@/utils/date'

type CalendarPeriod = NonNullable<
  NonNullable<MyBookingCalendarTabQuery['materialBooking']>['periods']
>[number]

type Props = {
  period: CalendarPeriod
  canManage: boolean
  isOwner: boolean
  onCancel: (id: string) => void
  onRestore: (id: string) => void
  loading: boolean
  locale: string
}

function extractTime(dateStr: string): string | null {
  const timePart = dateStr.includes('T') ? dateStr.split('T')[1] : null
  if (!timePart) return null
  const [h, m] = timePart.split(':')
  if (!h || !m) return null
  if (h === '00' && m === '00') return null
  return `${h.padStart(2, '0')}:${m.padStart(2, '0')}`
}

function parseHourMinute(timeStr: string): { h: number; m: number } {
  const [h, m] = timeStr.split(':').map(Number)
  return { h: h ?? 0, m: m ?? 0 }
}

const FRISE_START = 6
const FRISE_END = 23
const FRISE_TOTAL = FRISE_END - FRISE_START

function HourlyFrise({
  startTime,
  endTime,
}: {
  startTime: string
  endTime: string
}) {
  const { h: sh, m: sm } = parseHourMinute(startTime)
  const { h: eh, m: em } = parseHourMinute(endTime)

  const startMin = (sh - FRISE_START) * 60 + sm
  const endMin = (eh - FRISE_START) * 60 + em

  const totalMin = FRISE_TOTAL * 60
  const leftPct = Math.max(0, (startMin / totalMin) * 100)
  const widthPct = Math.min(
    100 - leftPct,
    ((endMin - startMin) / totalMin) * 100
  )

  const hourMarkers = useMemo(() => {
    const markers = []
    for (let h = FRISE_START; h <= FRISE_END; h += 2) {
      markers.push(h)
    }
    return markers
  }, [])

  return (
    <Box w="full" pt={1}>
      <Box
        position="relative"
        w="full"
        h={5}
        borderRadius="full"
        bg="bg.subtle"
      >
        <Box
          position="absolute"
          top={0}
          left={`${leftPct}%`}
          w={`${widthPct}%`}
          h="full"
          bg="teal.500"
          borderRadius="full"
          minW="4px"
        />
      </Box>
      <HStack justify="space-between" mt={1} px={0}>
        {hourMarkers.map((h) => (
          <Text key={h} fontSize="2xs" color="fg.muted" lineHeight="1">
            {String(h).padStart(2, '0')}h
          </Text>
        ))}
      </HStack>
    </Box>
  )
}

const BookingCalendarDayDetailBase = ({
  period,
  canManage,
  isOwner,
  onCancel,
  onRestore,
  loading,
  locale,
}: Props) => {
  const { t } = useTranslation()
  const dateFnsLocale = dateFnsLocaleByAppLocale(locale)

  const startDate = parseISO(period.startDate)
  const endDate = parseISO(period.endDate)

  const dayLabel = format(startDate, 'EEEE d MMMM yyyy', {
    locale: dateFnsLocale,
  })
  const startTime = extractTime(period.startDate)
  const endTime = extractTime(period.endDate)
  const isCanceled = period.status === 'canceled'

  const userSide = isOwner ? 'owner' : 'applicant'
  const canceledBySide = period.canceledBySide ?? 'owner'
  const canRestorePeriod = canManage && canceledBySide === userSide

  const durationLabel = useMemo(() => {
    if (!startTime || !endTime) return null
    const mins = differenceInMinutes(endDate, startDate)
    if (mins <= 0) return null
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return h > 0 ? `${h}h${m > 0 ? String(m).padStart(2, '0') : ''}` : `${m}min`
  }, [startDate, endDate, startTime, endTime])

  const isHourly = period.periodType === RentalPeriodType.Hour

  return (
    <Box
      mt={3}
      p={3}
      bg="bg.subtle"
      borderRadius="xl"
      borderWidth="1px"
      borderColor={isCanceled ? 'red.500/30' : 'teal.500/30'}
    >
      <VStack align="stretch" gap={2}>
        <HStack
          justify="space-between"
          align="flex-start"
          flexWrap="wrap"
          gap={2}
        >
          <VStack align="stretch" gap={0.5}>
            <Text
              fontSize="sm"
              fontWeight="semibold"
              textTransform="capitalize"
            >
              {dayLabel}
            </Text>
            {startTime && endTime && (
              <Text fontSize="xs" color="fg.muted">
                {startTime} → {endTime}
                {durationLabel && ` · ${durationLabel}`}
              </Text>
            )}
          </VStack>

          <HStack gap={2} flexShrink={0}>
            {isCanceled ? (
              <>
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
                {canManage && (
                  <Tooltip
                    content={t(
                      'pooling.booking.show.calendar.period.restoreDisabledTooltip'
                    )}
                    disabled={canRestorePeriod}
                  >
                    <Button
                      size="xs"
                      colorPalette="teal"
                      variant="outline"
                      onClick={() => canRestorePeriod && onRestore(period.id)}
                      loading={loading}
                      disabled={!canRestorePeriod}
                    >
                      {t('pooling.booking.show.calendar.restoreAction')}
                    </Button>
                  </Tooltip>
                )}
              </>
            ) : (
              <>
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
                {canManage && (
                  <Button
                    size="xs"
                    colorPalette="red"
                    variant="outline"
                    onClick={() => onCancel(period.id)}
                    loading={loading}
                  >
                    {t('pooling.booking.show.calendar.cancelAction')}
                  </Button>
                )}
              </>
            )}
          </HStack>
        </HStack>

        {isCanceled && period.canceledBy?.fullname && (
          <Text fontSize="xs" color="fg.muted">
            {t('pooling.booking.show.calendar.canceledBy', {
              name: period.canceledBy.fullname,
            })}
            {period.canceledReason && ` · ${period.canceledReason}`}
          </Text>
        )}

        {isHourly && startTime && endTime && !isCanceled && (
          <HourlyFrise startTime={startTime} endTime={endTime} />
        )}
      </VStack>
    </Box>
  )
}

export const BookingCalendarDayDetail = memo(BookingCalendarDayDetailBase)
