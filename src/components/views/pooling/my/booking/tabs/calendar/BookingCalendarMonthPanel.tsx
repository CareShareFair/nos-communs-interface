import { Box, HStack, Text, VStack } from '@chakra-ui/react'
import { format, parseISO } from 'date-fns'
import React, { memo, useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { SmartCalendar } from '@/components/molecules/Booking/SmartCalendar'
import type { DateColorRange } from '@/domain/booking/types'
import type { MyBookingCalendarTabQuery } from '@/graphql/api/generated'

import { BookingCalendarDayDetail } from './BookingCalendarDayDetail'

type CalendarPeriod = NonNullable<
  NonNullable<MyBookingCalendarTabQuery['materialBooking']>['periods']
>[number]

type Props = {
  colorRanges: DateColorRange[]
  bookedDays: Date[]
  locale: string
  calendarStartDate: string | null
  calendarEndDate: string | null
  periods: CalendarPeriod[]
  canManage: boolean
  isOwner: boolean
  onCancel: (id: string) => void
  onRestore: (id: string) => void
  loadingId: string | null
}

function toDateKey(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

function periodDateKey(period: CalendarPeriod): string {
  return period.startDate.split('T')[0]
}

const BookingCalendarMonthPanelBase = ({
  colorRanges,
  bookedDays,
  locale,
  calendarStartDate,
  calendarEndDate,
  periods,
  canManage,
  isOwner,
  onCancel,
  onRestore,
  loadingId,
}: Props) => {
  const { t } = useTranslation()
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null)

  const selectedPeriod = selectedDateKey
    ? (periods.find((p) => periodDateKey(p) === selectedDateKey) ?? null)
    : null

  const handleDaySelect = useCallback(
    (date: Date) => {
      const key = toDateKey(date)
      const hasPeriod = periods.some((p) => periodDateKey(p) === key)
      if (!hasPeriod) {
        setSelectedDateKey(null)
        return
      }
      setSelectedDateKey((prev) => (prev === key ? null : key))
    },
    [periods]
  )

  return (
    <VStack align="stretch" gap={3} flex={1} minW={0} w="full">
      <SmartCalendar
        startDate={null}
        endDate={null}
        bookedDays={bookedDays}
        colorRanges={colorRanges}
        monthsShown={1}
        onDatesChange={() => {}}
        locale={locale}
        readOnly={true}
        initialViewDate={calendarStartDate}
        minViewDate={calendarStartDate}
        maxViewDate={calendarEndDate}
        onDaySelect={handleDaySelect}
      />

      {selectedPeriod && (
        <BookingCalendarDayDetail
          period={selectedPeriod}
          canManage={canManage}
          isOwner={isOwner}
          onCancel={onCancel}
          onRestore={onRestore}
          loading={loadingId === selectedPeriod.id}
          locale={locale}
        />
      )}

      <HStack gap={4} flexWrap="wrap">
        <LegendActive label={t('pooling.booking.show.calendar.legendActive')} />
        <LegendCanceled
          label={t('pooling.booking.show.calendar.legendCanceled')}
        />
        <LegendUnavailable
          label={t('pooling.booking.show.calendar.legendTaken')}
        />
      </HStack>
    </VStack>
  )
}

function LegendActive({ label }: { label: string }) {
  return (
    <HStack gap={1.5}>
      <Box
        w={5}
        h={3}
        borderRadius="sm"
        bg="brand.200"
        _dark={{ bg: 'brand.700/50' }}
        flexShrink={0}
      />
      <Text fontSize="xs" color="fg.muted">
        {label}
      </Text>
    </HStack>
  )
}

function LegendCanceled({ label }: { label: string }) {
  return (
    <HStack gap={1.5}>
      <Box
        w={5}
        h={3}
        borderRadius="sm"
        bg="red.200"
        _dark={{ bg: 'red.700/50' }}
        flexShrink={0}
      />
      <Text fontSize="xs" color="fg.muted">
        {label}
      </Text>
    </HStack>
  )
}

function LegendUnavailable({ label }: { label: string }) {
  return (
    <HStack gap={1.5}>
      <Box
        w={5}
        h={3}
        borderRadius="sm"
        bg="red.50"
        backgroundImage="repeating-linear-gradient(117deg, transparent, transparent 3px, rgba(239, 68, 68, 0.35) 3px, rgba(239, 68, 68, 0.35) 6px)"
        _dark={{ bg: 'red.900/20' }}
        flexShrink={0}
      />
      <Text fontSize="xs" color="fg.muted">
        {label}
      </Text>
    </HStack>
  )
}

export const BookingCalendarMonthPanel = memo(BookingCalendarMonthPanelBase)
