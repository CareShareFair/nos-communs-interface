import { useApolloClient, useMutation } from '@apollo/client/react'
import {
  Box,
  Flex,
  Grid,
  GridItem,
  HStack,
  Text,
  Textarea,
  VStack,
} from '@chakra-ui/react'
import { format, parseISO } from 'date-fns'
import React, { memo, useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCalendar, LuRepeat, LuTriangleAlert } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { refetchActiveApolloQueries } from '@/apollo/refetchActiveQueries'
import { SmartCalendar } from '@/components/molecules/Booking/SmartCalendar'
import {
  RecurrenceConfig,
  WeekdayName,
} from '@/components/molecules/Form/Pooling/Material/Booking/AvailabilityPlanning/RecurrenceFields'
import { Button } from '@/components/ui/button'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from '@/components/ui/dialog'
import type { DateColorRange } from '@/domain/booking/types'
import { BookingPeriod, periodsToColorRanges } from '@/domain/booking/types'
import type { MyBookingCalendarTabQuery } from '@/graphql/api/generated'
import {
  CancelMaterialBookingPeriodDocument,
  PickUpMaterialBookingOccurrenceDocument,
  RentalPeriodType,
  RestoreMaterialBookingPeriodDocument,
  ReturnMaterialBookingOccurrenceDocument,
} from '@/graphql/api/generated'
import { dateFnsLocaleByAppLocale } from '@/utils/date'
import { formatRecurrenceConfig } from '@/utils/formatRecurrenceRule'

import { BookingCalendarMonthPanel } from './calendar/BookingCalendarMonthPanel'
import { BookingCalendarPeriodsPanel } from './calendar/BookingCalendarPeriodsPanel'
import { BookingCalendarSinglePeriodCard } from './calendar/BookingCalendarSinglePeriodCard'
import { BookingCalendarWeekPanel } from './calendar/BookingCalendarWeekPanel'
import { BookingReschedulePanel } from './calendar/BookingReschedulePanel'

const EDITABLE_STATUSES = ['pending', 'counter_proposal']

function extractBookingTime(dateStr: string | null | undefined): string | null {
  if (!dateStr) return null
  const timePart = dateStr.includes('T')
    ? dateStr.split('T')[1]
    : dateStr.split(' ')[1]
  if (!timePart) return null
  const [h, m] = timePart.split(':')
  if (!h || !m) return null
  if (h === '00' && m === '00') return null
  return `${h.padStart(2, '0')}:${m.padStart(2, '0')}`
}

function apiRuleToConfig(rule: Record<string, unknown> | null | undefined): {
  isRecurring: boolean
  config: RecurrenceConfig
} {
  const defaultConfig: RecurrenceConfig = {
    intervalUnit: 'week',
    intervalValue: 1,
    weekdays: [],
    monthlyMode: 'same_date',
    endMode: 'count',
    until: null,
    occurrenceCount: 4,
  }
  if (!rule || typeof rule !== 'object') {
    return { isRecurring: false, config: defaultConfig }
  }
  const config: RecurrenceConfig = {
    intervalUnit:
      (rule.intervalUnit as RecurrenceConfig['intervalUnit']) ?? 'week',
    intervalValue:
      typeof rule.intervalValue === 'number' ? rule.intervalValue : 1,
    weekdays: Array.isArray(rule.weekdays)
      ? (rule.weekdays as WeekdayName[])
      : [],
    monthlyMode:
      (rule.monthlyMode as RecurrenceConfig['monthlyMode']) ?? 'same_date',
    endMode: rule.until ? 'until' : 'count',
    until: typeof rule.until === 'string' ? rule.until : null,
    occurrenceCount:
      typeof rule.occurrenceCount === 'number' ? rule.occurrenceCount : 4,
  }
  return { isRecurring: true, config }
}

function parseApiDateToLocal(dateStr: string): Date {
  const datePart = dateStr.split('T')[0]
  const [year, month, day] = datePart.split('-').map(Number)
  return new Date(year, month - 1, day)
}

const CANCELED_COLOR: DateColorRange['color'] = {
  bg: 'red.300',
  bgLight: 'red.100',
  text: 'red.700',
  border: 'red.300',
}

type Booking = NonNullable<MyBookingCalendarTabQuery['materialBooking']>
type CalendarPeriod = NonNullable<Booking['periods']>[number]

type BookingShowCalendarTabProps = {
  booking: Booking
  bookingStatus: string
  bookingIri: string
  locale: string
  isOwner: boolean
}

const BookingShowCalendarTabBase = ({
  booking,
  bookingStatus,
  bookingIri,
  locale,
  isOwner,
}: BookingShowCalendarTabProps) => {
  const { t, i18n } = useTranslation()
  const apolloClient = useApolloClient()

  const [cancelPeriod] = useMutation(CancelMaterialBookingPeriodDocument)
  const [restorePeriod] = useMutation(RestoreMaterialBookingPeriodDocument)
  const [pickUpOccurrence] = useMutation(
    PickUpMaterialBookingOccurrenceDocument
  )
  const [returnOccurrence] = useMutation(
    ReturnMaterialBookingOccurrenceDocument
  )
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [pendingCancelId, setPendingCancelId] = useState<string | null>(null)
  const [cancelReason, setCancelReason] = useState('')

  const isRecurringEnabled =
    booking.material?.mainOwnershipCircle?.recurringBookingFeature ?? false
  const canReschedule = EDITABLE_STATUSES.includes(bookingStatus)

  const initialRecurrence = useMemo(
    () =>
      apiRuleToConfig(booking.recurrenceRule as Record<string, unknown> | null),
    [booking.id]
  )
  const hasRecurrenceRule = !!booking.recurrenceRule

  const showManagementUI = hasRecurrenceRule
  const MANAGEABLE_STATUSES = ['pending', 'counter_proposal', 'confirmed']
  const canManagePeriods = MANAGEABLE_STATUSES.includes(bookingStatus)

  const allPeriods: CalendarPeriod[] = booking.periods ?? []
  const dateFnsLocale = dateFnsLocaleByAppLocale(locale)
  const pendingCancelPeriod = useMemo(
    () => allPeriods.find((p) => p.id === pendingCancelId) ?? null,
    [allPeriods, pendingCancelId]
  )
  const canceledPeriods = useMemo(
    () => allPeriods.filter((p) => p.status === 'canceled'),
    [allPeriods]
  )

  const handleCancel = useCallback((id: string) => {
    setCancelReason('')
    setPendingCancelId(id)
  }, [])

  const handleConfirmCancel = useCallback(async () => {
    if (!pendingCancelId) return
    const id = pendingCancelId
    setPendingCancelId(null)
    setLoadingId(id)
    try {
      await cancelPeriod({
        variables: { id, reason: cancelReason.trim() || undefined },
      })
      refetchActiveApolloQueries(apolloClient)
      toast.success(t('toasts:pooling.booking.period.cancel.success'))
    } catch {
      toast.error(t('toasts:pooling.booking.period.cancel.error'))
    } finally {
      setLoadingId(null)
    }
  }, [pendingCancelId, cancelReason, cancelPeriod, apolloClient, t])

  const handleRestore = useCallback(
    async (id: string) => {
      setLoadingId(id)
      try {
        await restorePeriod({ variables: { id } })
        refetchActiveApolloQueries(apolloClient)
        toast.success(t('toasts:pooling.booking.period.restore.success'))
      } catch {
        toast.error(t('toasts:pooling.booking.period.restore.error'))
      } finally {
        setLoadingId(null)
      }
    },
    [restorePeriod, apolloClient, t]
  )

  const handlePickUpOccurrence = useCallback(
    async (occurrenceId: string) => {
      setLoadingId(occurrenceId)
      try {
        await pickUpOccurrence({ variables: { id: occurrenceId } })
        refetchActiveApolloQueries(apolloClient)
        toast.success(t('toasts:pooling.booking.pickUp.success'))
      } catch {
        toast.error(t('toasts:pooling.booking.pickUp.error'))
      } finally {
        setLoadingId(null)
      }
    },
    [pickUpOccurrence, apolloClient, t]
  )

  const handleReturnOccurrence = useCallback(
    async (occurrenceId: string) => {
      setLoadingId(occurrenceId)
      try {
        await returnOccurrence({ variables: { id: occurrenceId } })
        refetchActiveApolloQueries(apolloClient)
        toast.success(t('pooling.booking.returnConsumables.success'))
      } catch {
        toast.error(t('pooling.booking.returnConsumables.error'))
      } finally {
        setLoadingId(null)
      }
    },
    [returnOccurrence, apolloClient, t]
  )

  const bookingPeriods = useMemo(
    (): BookingPeriod[] =>
      (booking?.periods ?? []).map((period) => ({
        id: period.id,
        startDate: period.startDate,
        endDate: period.endDate,
        price: period.price ?? 0,
        priceInEuros: period.priceInEuros ?? 0,
        periodType: period.periodType ?? 'day',
        quantity: period.quantity ?? 1,
        unitPriceInCents: period.unitPriceInCents ?? 0,
        unitPriceInEuros: period.unitPriceInEuros ?? 0,
        totalPriceInEuros: period.totalPriceInEuros ?? 0,
        effectiveInstanceCount: period.effectiveInstanceCount ?? 1,
      })),
    [booking?.periods]
  )

  const activeBookingPeriods = useMemo(
    () => bookingPeriods.filter((_, i) => allPeriods[i]?.status !== 'canceled'),
    [bookingPeriods, allPeriods]
  )

  const activeColorRanges = useMemo(
    () => periodsToColorRanges(activeBookingPeriods),
    [activeBookingPeriods]
  )

  const canceledColorRanges = useMemo(
    (): DateColorRange[] =>
      canceledPeriods.map((p) => ({
        startDate: parseApiDateToLocal(p.startDate),
        endDate: parseApiDateToLocal(p.endDate),
        periodType: 'canceled',
        color: CANCELED_COLOR,
        unitPriceInEuros: 0,
        quantity: 1,
      })),
    [canceledPeriods]
  )

  const colorRanges = useMemo(
    () => [...activeColorRanges, ...canceledColorRanges],
    [activeColorRanges, canceledColorRanges]
  )

  const calendarStartDate = useMemo(() => {
    if (!booking?.startDate) return null
    const d = new Date(booking.startDate)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }, [booking?.startDate])

  const calendarEndDate = useMemo(() => {
    if (!booking?.endDate) return null
    const d = new Date(booking.endDate)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }, [booking?.endDate])

  const bookedDays = useMemo(() => {
    const days: Date[] = []
    const addedDates = new Set<string>()

    const parseToLocalDate = (dateStr: string): Date => {
      const [year, month, day] = dateStr.split('T')[0].split('-').map(Number)
      return new Date(year, month - 1, day)
    }

    const addDay = (date: Date) => {
      const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
      if (!addedDates.has(key)) {
        addedDates.add(key)
        days.push(date)
      }
    }

    const currentPeriodKeys = new Set<string>()
    bookingPeriods.forEach((period) => {
      const start = parseToLocalDate(period.startDate)
      const end = parseToLocalDate(period.endDate)
      const cur = new Date(start)
      while (cur <= end) {
        currentPeriodKeys.add(
          `${cur.getFullYear()}-${cur.getMonth()}-${cur.getDate()}`
        )
        cur.setDate(cur.getDate() + 1)
      }
    })

    booking?.material?.bookings?.edges
      ?.filter(({ node }) => node?.id !== booking.id)
      .forEach((edge) => {
        edge.node?.periods?.forEach((period) => {
          const start = parseToLocalDate(period.startDate)
          const end = parseToLocalDate(period.endDate)
          const cur = new Date(start)
          while (cur <= end) {
            const key = `${cur.getFullYear()}-${cur.getMonth()}-${cur.getDate()}`
            if (!currentPeriodKeys.has(key)) addDay(new Date(cur))
            cur.setDate(cur.getDate() + 1)
          }
        })
      })

    return days
  }, [booking?.material?.bookings, booking?.id, bookingPeriods])

  const canceledPriceSum = useMemo(
    () => canceledPeriods.reduce((s, p) => s + (p.priceInEuros ?? 0), 0),
    [canceledPeriods]
  )

  const formattedCanceledAmount = useMemo(
    () =>
      new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: 'EUR',
      }).format(canceledPriceSum),
    [locale, canceledPriceSum]
  )

  const materialPricings = booking.material?.pricings?.edges ?? []
  const firstPricing = materialPricings[0]?.node
  const dayAmplitudeStartHour = firstPricing?.dayAmplitudeStartHour ?? 8
  const dayAmplitudeEndHour = firstPricing?.dayAmplitudeEndHour ?? 20

  // Detect hourly mode based on the booking's own data only (not material capabilities).
  // isHourlyFromPricing / isHourlyFromPricingConfig describe the material, not this booking.
  const isHourlyFromPeriods = allPeriods.some(
    (p) => p.periodType === RentalPeriodType.Hour
  )
  const isHourlyFromTimes = allPeriods.some((p) => {
    const timePart = p.startDate.includes('T')
      ? p.startDate.split('T')[1]
      : null
    return timePart !== null && !timePart.startsWith('00:00')
  })
  const isHourly = isHourlyFromPeriods || isHourlyFromTimes
  const totalPriceInEuros = (booking.price ?? 0) / 100

  if (bookingPeriods.length === 0) return null

  return (
    <Box bg="bg.panel" borderWidth="2px" borderRadius="2xl" p={5}>
      <HStack gap={4} mb={6}>
        <Flex
          w={12}
          h={12}
          borderRadius="xl"
          bg="teal.500/20"
          color="brand.fg"
          align="center"
          justify="center"
          flexShrink={0}
        >
          <LuCalendar size={20} />
        </Flex>
        <Text fontSize="lg" fontWeight="bold" flex={1}>
          {t('pooling.booking.show.tabs.calendrier')}
        </Text>
        {canReschedule && (
          <BookingReschedulePanel
            booking={booking}
            bookingIri={bookingIri}
            locale={locale}
            isRecurringEnabled={isRecurringEnabled}
            onSuccess={() => refetchActiveApolloQueries(apolloClient)}
          />
        )}
      </HStack>

      {showManagementUI ? (
        <VStack align="stretch" gap={4}>
          {hasRecurrenceRule && (
            <Box
              bg="teal.500/10"
              borderRadius="xl"
              p={3}
              borderWidth="1px"
              borderColor="teal.500/20"
            >
              <HStack gap={2}>
                <LuRepeat size={14} color="var(--chakra-colors-teal-500)" />
                <Text
                  fontSize="sm"
                  color="brand.700"
                  _dark={{ color: 'teal.300' }}
                  fontStyle="italic"
                >
                  {formatRecurrenceConfig(
                    initialRecurrence.config,
                    booking.startDate,
                    i18n.language,
                    t,
                    extractBookingTime(booking.startDate),
                    extractBookingTime(booking.endDate)
                  )}
                </Text>
              </HStack>
            </Box>
          )}

          {canceledPeriods.length > 0 && (
            <Box
              bg="orange.500/10"
              borderRadius="xl"
              p={3}
              borderWidth="1px"
              borderColor="orange.500/20"
            >
              <HStack gap={2}>
                <LuTriangleAlert
                  size={14}
                  color="var(--chakra-colors-orange-500)"
                />
                <Text
                  fontSize="sm"
                  color="orange.700"
                  _dark={{ color: 'orange.300' }}
                >
                  {t('pooling.booking.show.calendar.priceAdjusted', {
                    count: canceledPeriods.length,
                    amount: formattedCanceledAmount,
                  })}
                </Text>
              </HStack>
            </Box>
          )}

          <Grid
            templateColumns={{ base: '1fr', lg: '1fr 1fr' }}
            gap={6}
            alignItems="flex-start"
          >
            <GridItem>
              <Box
                bg={{ base: 'gray.50', _dark: 'gray.900' }}
                borderWidth="2px"
                borderColor="border.emphasized"
                borderRadius="xl"
                p={4}
              >
                <BookingCalendarPeriodsPanel
                  periods={allPeriods}
                  occurrences={(booking.occurrences ?? []).filter(
                    (o): o is NonNullable<typeof o> => o != null
                  )}
                  canManage={canManagePeriods}
                  canHandover={isOwner && bookingStatus === 'confirmed'}
                  isOwner={isOwner}
                  onCancel={handleCancel}
                  onRestore={handleRestore}
                  onPickUpOccurrence={handlePickUpOccurrence}
                  onReturnOccurrence={handleReturnOccurrence}
                  loadingId={loadingId}
                  locale={locale}
                />
              </Box>
            </GridItem>
            <GridItem>
              {isHourly ? (
                <BookingCalendarWeekPanel
                  periods={allPeriods}
                  dayAmplitudeStartHour={dayAmplitudeStartHour}
                  dayAmplitudeEndHour={dayAmplitudeEndHour}
                  locale={locale}
                />
              ) : (
                <Box
                  bg="bg.panel"
                  borderWidth="2px"
                  borderColor="border.emphasized"
                  borderRadius="xl"
                  p={4}
                >
                  <BookingCalendarMonthPanel
                    colorRanges={colorRanges}
                    bookedDays={bookedDays}
                    locale={locale}
                    calendarStartDate={calendarStartDate}
                    calendarEndDate={calendarEndDate}
                    periods={allPeriods}
                    canManage={canManagePeriods}
                    isOwner={isOwner}
                    onCancel={handleCancel}
                    onRestore={handleRestore}
                    loadingId={loadingId}
                  />
                </Box>
              )}
            </GridItem>
          </Grid>
        </VStack>
      ) : (
        <Grid
          templateColumns={{ base: '1fr', lg: '1fr 1fr' }}
          gap={6}
          alignItems="flex-start"
        >
          <GridItem>
            {allPeriods[0] && (
              <BookingCalendarSinglePeriodCard
                period={allPeriods[0]}
                totalPriceInEuros={totalPriceInEuros}
                locale={locale}
              />
            )}
          </GridItem>
          <GridItem>
            {isHourly ? (
              <BookingCalendarWeekPanel
                periods={allPeriods}
                dayAmplitudeStartHour={dayAmplitudeStartHour}
                dayAmplitudeEndHour={dayAmplitudeEndHour}
                locale={locale}
              />
            ) : (
              <Box
                bg={{ base: 'gray.50', _dark: 'gray.900' }}
                borderWidth="2px"
                borderColor="border.emphasized"
                borderRadius="xl"
                p={4}
              >
                <SmartCalendar
                  startDate={null}
                  endDate={null}
                  bookedDays={bookedDays}
                  colorRanges={activeColorRanges}
                  monthsShown={1}
                  onDatesChange={() => {}}
                  locale={locale}
                  readOnly={true}
                  initialViewDate={calendarStartDate}
                  minViewDate={calendarStartDate}
                  maxViewDate={calendarEndDate}
                />
              </Box>
            )}
          </GridItem>
        </Grid>
      )}

      <DialogRoot
        open={pendingCancelId !== null}
        onOpenChange={(d) => {
          if (!d.open) setPendingCancelId(null)
        }}
        placement="center"
        role="alertdialog"
      >
        <DialogContent>
          <DialogCloseTrigger />
          <DialogHeader>
            <DialogTitle>
              {t('pooling.booking.show.calendar.cancelDialog.title')}
            </DialogTitle>
          </DialogHeader>
          <DialogBody>
            <VStack align="stretch" gap={3}>
              {pendingCancelPeriod && (
                <Text fontSize="sm" fontWeight="medium">
                  {format(
                    parseISO(pendingCancelPeriod.startDate),
                    'EEEE d MMMM',
                    { locale: dateFnsLocale }
                  )}
                </Text>
              )}
              <Text fontSize="sm" color="fg.muted">
                {t('pooling.booking.show.calendar.cancelDialog.description')}
              </Text>
              <Textarea
                placeholder={t(
                  'pooling.booking.show.calendar.cancelDialog.reasonPlaceholder'
                )}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows={3}
                resize="vertical"
              />
            </VStack>
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPendingCancelId(null)}>
              {t('global:cancel')}
            </Button>
            <Button colorPalette="red" onClick={handleConfirmCancel}>
              {t('pooling.booking.show.calendar.cancelDialog.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    </Box>
  )
}

export const BookingShowCalendarTab = memo(BookingShowCalendarTabBase)
