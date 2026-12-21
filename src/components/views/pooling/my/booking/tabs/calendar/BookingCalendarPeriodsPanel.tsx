import {
  Box,
  Collapsible,
  CollapsibleContent,
  CollapsibleRoot,
  Flex,
  HStack,
  IconButton,
  Text,
  VStack,
} from '@chakra-ui/react'
import { format, parseISO, startOfISOWeek } from 'date-fns'
import React, { memo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronDown, LuChevronUp } from 'react-icons/lu'

import type { MyBookingCalendarTabQuery } from '@/graphql/api/generated'
import { dateFnsLocaleByAppLocale } from '@/utils/date'

import { BookingCalendarCanceledRow } from './BookingCalendarCanceledRow'
import { BookingCalendarPeriodRow } from './BookingCalendarPeriodRow'

type CalendarPeriod = NonNullable<
  NonNullable<MyBookingCalendarTabQuery['materialBooking']>['periods']
>[number]
type CalendarOccurrence = NonNullable<
  NonNullable<MyBookingCalendarTabQuery['materialBooking']>['occurrences']
>[number]

type Props = {
  periods: CalendarPeriod[]
  occurrences?: CalendarOccurrence[]
  canManage: boolean
  canHandover?: boolean
  isOwner: boolean
  onCancel: (id: string) => void
  onRestore: (id: string) => void
  onPickUpOccurrence?: (occurrenceId: string) => void
  onReturnOccurrence?: (occurrenceId: string) => void
  loadingId: string | null
  locale: string
}

function groupByWeek(
  periods: CalendarPeriod[],
  locale: ReturnType<typeof dateFnsLocaleByAppLocale>
): Array<{ weekKey: string; weekLabel: string; periods: CalendarPeriod[] }> {
  const groups = new Map<
    string,
    { weekLabel: string; periods: CalendarPeriod[] }
  >()

  for (const period of periods) {
    const date = parseISO(period.startDate)
    const weekStart = startOfISOWeek(date)
    const weekKey = format(weekStart, 'yyyy-MM-dd')
    const weekLabel = format(weekStart, 'd MMM', { locale })

    if (!groups.has(weekKey)) {
      groups.set(weekKey, { weekLabel, periods: [] })
    }
    groups.get(weekKey)!.periods.push(period)
  }

  return Array.from(groups.entries()).map(([weekKey, value]) => ({
    weekKey,
    weekLabel: value.weekLabel,
    periods: value.periods,
  }))
}

const BookingCalendarPeriodsPanelBase = ({
  periods,
  occurrences = [],
  canManage,
  canHandover = false,
  isOwner,
  onCancel,
  onRestore,
  onPickUpOccurrence,
  onReturnOccurrence,
  loadingId,
  locale,
}: Props) => {
  const { t } = useTranslation()
  const dateFnsLocale = dateFnsLocaleByAppLocale(locale)
  const [isCanceledOpen, setIsCanceledOpen] = useState(false)

  const matchOccurrence = (
    period: CalendarPeriod
  ): CalendarOccurrence | undefined => {
    const pStart = parseISO(period.startDate).getTime()
    return occurrences.find((occ) => {
      const oStart = parseISO(occ.startDate).getTime()
      const oEnd = parseISO(occ.endDate).getTime()
      return pStart >= oStart && pStart <= oEnd
    })
  }

  const userSide = isOwner ? 'owner' : 'applicant'
  const canRestorePeriod = (period: CalendarPeriod): boolean => {
    if (!canManage) return false
    const bySide = period.canceledBySide ?? 'owner'
    return bySide === userSide
  }

  const sortedAll = [...periods].sort(
    (a, b) => parseISO(a.startDate).getTime() - parseISO(b.startDate).getTime()
  )

  const activePeriods = sortedAll.filter((p) => p.status !== 'canceled')
  const canceledPeriods = sortedAll.filter((p) => p.status === 'canceled')
  const total = sortedAll.length

  const getIndex = (period: CalendarPeriod): number =>
    sortedAll.indexOf(period) + 1

  const weekGroups = groupByWeek(activePeriods, dateFnsLocale)

  return (
    <VStack align="stretch" gap={4} flex={1} minW={0}>
      <HStack justify="space-between" align="center" flexWrap="wrap" gap={2}>
        <Text fontSize="sm" fontWeight="bold">
          {t('pooling.booking.show.calendar.slotsReserved')}
        </Text>
        <HStack gap={2}>
          <Text
            fontSize="xs"
            color="teal.600"
            _dark={{ color: 'teal.300' }}
            fontWeight="medium"
          >
            {t('pooling.booking.show.calendar.slotsActive', {
              count: activePeriods.length,
            })}
          </Text>
          {canceledPeriods.length > 0 && (
            <>
              <Text fontSize="xs" color="fg.muted">
                ·
              </Text>
              <Text fontSize="xs" color="red.500" fontWeight="medium">
                {t('pooling.booking.show.calendar.slotsCanceled', {
                  count: canceledPeriods.length,
                })}
              </Text>
            </>
          )}
        </HStack>
      </HStack>

      {weekGroups.map(({ weekKey, weekLabel, periods: weekPeriods }) => (
        <Box key={weekKey}>
          <HStack gap={2} mb={2}>
            <Text
              fontSize="xs"
              color="fg.muted"
              fontWeight="semibold"
              textTransform="uppercase"
            >
              {t('pooling.booking.show.calendar.weekLabel', {
                date: weekLabel,
              })}
            </Text>
            <Text fontSize="xs" color="fg.muted">
              ·
            </Text>
            <Text fontSize="xs" color="fg.muted">
              {t('pooling.booking.show.calendar.slotsCount', {
                count: weekPeriods.length,
              })}
            </Text>
          </HStack>
          <VStack align="stretch" gap={2}>
            {weekPeriods.map((period) => {
              const occ = matchOccurrence(period)
              return (
                <BookingCalendarPeriodRow
                  key={period.id}
                  period={period}
                  occurrence={occ}
                  index={getIndex(period)}
                  total={total}
                  canCancel={canManage}
                  canHandover={canHandover}
                  onCancel={onCancel}
                  onPickUp={onPickUpOccurrence}
                  onReturn={onReturnOccurrence}
                  loading={
                    loadingId === period.id ||
                    (occ != null && loadingId === occ.id)
                  }
                  locale={locale}
                />
              )
            })}
          </VStack>
        </Box>
      ))}

      {activePeriods.length === 0 && (
        <Box py={4} textAlign="center">
          <Text fontSize="sm" color="fg.muted">
            {t('pooling.booking.show.calendar.slotsCanceled', {
              count: 0,
            })}
          </Text>
        </Box>
      )}

      {canceledPeriods.length > 0 && (
        <CollapsibleRoot
          open={isCanceledOpen}
          onOpenChange={(d) => setIsCanceledOpen(d.open)}
        >
          <Box borderTopWidth="1px" borderColor="border.subtle" pt={3}>
            <HStack justify="space-between" align="center">
              <Text fontSize="xs" color="red.500" fontWeight="semibold">
                {t('pooling.booking.show.calendar.canceledSection')} (
                {canceledPeriods.length})
              </Text>
              <Collapsible.Trigger asChild>
                <IconButton
                  variant="ghost"
                  size="xs"
                  aria-label={
                    isCanceledOpen ? t('global:collapse') : t('global:expand')
                  }
                  color="fg.muted"
                >
                  {isCanceledOpen ? <LuChevronUp /> : <LuChevronDown />}
                </IconButton>
              </Collapsible.Trigger>
            </HStack>
            <CollapsibleContent>
              <VStack align="stretch" gap={2} mt={2}>
                {canceledPeriods.map((period) => (
                  <BookingCalendarCanceledRow
                    key={period.id}
                    period={period}
                    index={getIndex(period)}
                    total={total}
                    canRestore={canManage}
                    restoreDisabled={!canRestorePeriod(period)}
                    onRestore={onRestore}
                    loading={loadingId === period.id}
                    locale={locale}
                  />
                ))}
              </VStack>
            </CollapsibleContent>
          </Box>
        </CollapsibleRoot>
      )}
    </VStack>
  )
}

export const BookingCalendarPeriodsPanel = memo(BookingCalendarPeriodsPanelBase)
