import { useQuery } from '@apollo/client/react'
import {
  Box,
  Card,
  HStack,
  Input,
  SimpleGrid,
  Stack,
  Text,
  VStack,
} from '@chakra-ui/react'
import { addDays, format, isSameDay, parseISO, startOfDay } from 'date-fns'
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'

import { BookingCard } from '@/components/molecules/Cards/BookingCard'
import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'
import { Pagination } from '@/components/ui/pagination'
import {
  BookingScope,
  BookingTable__MaterialBookingFragment,
  CommunityDashboardBookingsSectionDocument,
  CommunityDashboardBookingsSectionQuery,
  CommunityDashboardBookingsSectionQueryVariables,
} from '@/graphql/api/generated'
import { usePagination } from '@/hooks/usePagination'
import { dateFnsLocaleByAppLocale } from '@/utils/date'

type BookingPeriod =
  | 'thisWeek'
  | 'thisMonth'
  | 'lastWeek'
  | 'nextWeek'
  | 'nextMonth'
  | 'lastMonth'
  | 'thisYear'
  | 'lastYear'
  | 'nextYear'
  | 'custom'

type BookingPeriodContextType = {
  period: BookingPeriod
  setPeriod: (period: BookingPeriod) => void
  customStart: string
  customEnd: string
  setCustomStart: (value: string) => void
  setCustomEnd: (value: string) => void
}

const BookingPeriodContext = createContext<
  BookingPeriodContextType | undefined
>(undefined)

export const useBookingPeriod = () => {
  const context = useContext(BookingPeriodContext)
  if (!context) {
    throw new Error(
      'useBookingPeriod must be used within CommunityDashboardBookingsProvider'
    )
  }
  return context
}

export const CommunityDashboardBookingsProvider = ({
  children,
}: {
  children: React.ReactNode
}) => {
  const [period, setPeriod] = useState<BookingPeriod>('thisWeek')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')

  return (
    <BookingPeriodContext.Provider
      value={{
        period,
        setPeriod,
        customStart,
        customEnd,
        setCustomStart,
        setCustomEnd,
      }}
    >
      {children}
    </BookingPeriodContext.Provider>
  )
}

export const CommunityDashboardPeriodSelector = () => {
  const { t } = useTranslation()
  const {
    period,
    setPeriod,
    customStart,
    customEnd,
    setCustomStart,
    setCustomEnd,
  } = useBookingPeriod()

  const periodOptions: Array<{ value: BookingPeriod; label: string }> = [
    {
      value: 'thisWeek',
      label: t('communities.dashboard.bookings.period.thisWeek'),
    },
    {
      value: 'lastWeek',
      label: t('communities.dashboard.bookings.period.lastWeek'),
    },
    {
      value: 'nextWeek',
      label: t('communities.dashboard.bookings.period.nextWeek'),
    },
    {
      value: 'thisMonth',
      label: t('communities.dashboard.bookings.period.thisMonth'),
    },
    {
      value: 'lastMonth',
      label: t('communities.dashboard.bookings.period.lastMonth'),
    },
    {
      value: 'nextMonth',
      label: t('communities.dashboard.bookings.period.nextMonth'),
    },
    {
      value: 'thisYear',
      label: t('communities.dashboard.bookings.period.thisYear'),
    },
    {
      value: 'lastYear',
      label: t('communities.dashboard.bookings.period.lastYear'),
    },
    {
      value: 'nextYear',
      label: t('communities.dashboard.bookings.period.nextYear'),
    },
    {
      value: 'custom',
      label: t('communities.dashboard.bookings.period.custom'),
    },
  ]

  return (
    <VStack align="flex-end" gap="3">
      <HStack gap="3" flexWrap="wrap" justifyContent="flex-end">
        <Text fontSize="sm" color="fg.muted">
          {t('communities.dashboard.bookings.period.label')}
        </Text>
        <NativeSelectRoot size="sm" width="220px">
          <NativeSelectField
            value={period}
            onChange={(event) => setPeriod(event.target.value as BookingPeriod)}
            items={periodOptions.map((option) => ({
              label: option.label,
              value: option.value,
            }))}
          />
        </NativeSelectRoot>
      </HStack>
      {period === 'custom' && (
        <HStack gap="3">
          <Stack gap="1">
            <Text fontSize="xs" color="fg.muted">
              {t('communities.dashboard.bookings.period.start')}
            </Text>
            <Input
              type="date"
              size="sm"
              value={customStart}
              onChange={(event) => setCustomStart(event.target.value)}
            />
          </Stack>
          <Stack gap="1">
            <Text fontSize="xs" color="fg.muted">
              {t('communities.dashboard.bookings.period.end')}
            </Text>
            <Input
              type="date"
              size="sm"
              value={customEnd}
              onChange={(event) => setCustomEnd(event.target.value)}
            />
          </Stack>
        </HStack>
      )}
    </VStack>
  )
}

const BOOKING_STATUSES = [
  'pending',
  'confirmed',
  'counter_proposal',
  'closed',
  'returned',
  'canceled',
] as const

export const CommunityDashboardBookingsSection = () => {
  const { t, i18n } = useTranslation()
  const { period, customStart, customEnd } = useBookingPeriod()
  const pagination = usePagination({ pageSize: 12 })
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [scopeFilter, setScopeFilter] = useState<BookingScope>(
    BookingScope.Both
  )

  useEffect(() => {
    pagination.resetPagination()
  }, [
    pagination.resetPagination,
    period,
    customStart,
    customEnd,
    statusFilter,
    scopeFilter,
  ])

  const dateLocale = dateFnsLocaleByAppLocale(
    i18n.resolvedLanguage ?? i18n.language
  )

  const skip = period === 'custom' && (customStart === '' || customEnd === '')

  const variables =
    useMemo<CommunityDashboardBookingsSectionQueryVariables>(() => {
      const statusList = statusFilter ? [statusFilter] : [...BOOKING_STATUSES]
      if (period === 'custom') {
        return {
          period,
          periodStart: customStart,
          periodEnd: customEnd,
          scope: scopeFilter,
          statusList,
        }
      }
      return {
        period,
        scope: scopeFilter,
        statusList,
      }
    }, [period, customStart, customEnd, scopeFilter, statusFilter])

  const { data } = useQuery<
    CommunityDashboardBookingsSectionQuery,
    CommunityDashboardBookingsSectionQueryVariables
  >(CommunityDashboardBookingsSectionDocument, {
    variables: { ...variables, ...pagination.variables },
    skip,
  })

  const rawPageInfo = data?.materialBookings?.pageInfo
  const pageInfo =
    rawPageInfo &&
    typeof rawPageInfo.hasNextPage === 'boolean' &&
    typeof rawPageInfo.hasPreviousPage === 'boolean'
      ? {
          startCursor: rawPageInfo.startCursor,
          endCursor: rawPageInfo.endCursor,
          hasNextPage: rawPageInfo.hasNextPage,
          hasPreviousPage: rawPageInfo.hasPreviousPage,
        }
      : undefined

  const bookings =
    data?.materialBookings?.edges?.map((edge) => edge?.node).filter(Boolean) ||
    []
  const validBookings = useMemo(
    () => bookings.filter((booking) => Boolean(booking?.material)),
    [bookings]
  )

  const groupedBookings = useMemo(() => {
    const today = startOfDay(new Date())
    const tomorrow = startOfDay(addDays(new Date(), 1))

    const formatLabel = (date: Date) => {
      if (isSameDay(date, today)) {
        return t('communities.dashboard.bookings.day.today')
      }
      if (isSameDay(date, tomorrow)) {
        return t('communities.dashboard.bookings.day.tomorrow')
      }
      const formatted = format(date, 'EEEE d MMMM', { locale: dateLocale })
      return formatted.charAt(0).toUpperCase() + formatted.slice(1)
    }

    const groups: Array<{
      label: string
      items: BookingTable__MaterialBookingFragment[]
    }> = []

    validBookings.forEach((booking) => {
      if (!booking?.startDate) return
      const bookingDate = startOfDay(parseISO(booking.startDate))
      const label = formatLabel(bookingDate)
      const lastGroup = groups[groups.length - 1]
      if (lastGroup && lastGroup.label === label) {
        lastGroup.items.push(booking as BookingTable__MaterialBookingFragment)
      } else {
        groups.push({
          label,
          items: [booking as BookingTable__MaterialBookingFragment],
        })
      }
    })

    return groups.filter((group) => group.items.length > 0)
  }, [validBookings, t, dateLocale])

  const statusOptions = useMemo(
    () => [
      {
        value: '',
        label: t('communities.dashboard.bookings.filters.status.all'),
      },
      ...BOOKING_STATUSES.map((s) => ({
        value: s,
        label: t(`pooling.booking.status_${s}`),
      })),
    ],
    [t]
  )

  const scopeOptions = useMemo(
    () => [
      {
        value: BookingScope.Both,
        label: t('communities.dashboard.bookings.filters.scope.both'),
      },
      {
        value: BookingScope.AsApplicant,
        label: t('communities.dashboard.bookings.filters.scope.asApplicant'),
      },
      {
        value: BookingScope.AsOwner,
        label: t('communities.dashboard.bookings.filters.scope.asOwner'),
      },
    ],
    [t]
  )

  return (
    <Card.Root>
      <Card.Header>
        <Stack gap="3">
          <Stack gap="1">
            <Text fontSize="lg" fontWeight="semibold">
              {t('menu.my.bookings', { context: 'circle' })}
            </Text>
            <Text fontSize="sm" color="fg.muted">
              {t('communities.dashboard.bookings.description')}
            </Text>
          </Stack>
          <HStack gap="3" flexWrap="wrap">
            <HStack gap="2">
              <Text fontSize="sm" color="fg.muted">
                {t('communities.dashboard.bookings.filters.status.label')}
              </Text>
              <NativeSelectRoot size="sm" width="180px">
                <NativeSelectField
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  items={statusOptions.map((o) => ({
                    label: o.label,
                    value: o.value,
                  }))}
                />
              </NativeSelectRoot>
            </HStack>
            <HStack gap="2">
              <Text fontSize="sm" color="fg.muted">
                {t('communities.dashboard.bookings.filters.scope.label')}
              </Text>
              <NativeSelectRoot size="sm" width="200px">
                <NativeSelectField
                  value={scopeFilter}
                  onChange={(e) =>
                    setScopeFilter(e.target.value as BookingScope)
                  }
                  items={scopeOptions.map((o) => ({
                    label: o.label,
                    value: o.value,
                  }))}
                />
              </NativeSelectRoot>
            </HStack>
          </HStack>
        </Stack>
      </Card.Header>
      <Card.Body>
        {groupedBookings.length === 0 ? (
          <Text color="fg.muted">
            {t('pooling.booking.index.empty.as_owner.title_circle')}
          </Text>
        ) : (
          <Stack gap="6">
            {groupedBookings.map((group) => (
              <Stack key={group.label} gap="3">
                <Text fontSize="sm" fontWeight="semibold" color="fg.muted">
                  {group.label}
                </Text>
                <SimpleGrid columns={{ base: 1, lg: 2 }} gap="6">
                  {group.items.map((booking) => (
                    <BookingCard
                      key={booking.id}
                      booking={booking}
                      side="owner"
                      showStatusTag={true}
                    />
                  ))}
                </SimpleGrid>
              </Stack>
            ))}
          </Stack>
        )}
        <Pagination
          pageInfo={pageInfo}
          totalCount={data?.materialBookings?.totalCount || 0}
          pageSize={12}
          onNextPage={pagination.goToNextPage}
          onPreviousPage={pagination.goToPreviousPage}
          showPageSizeSelector={false}
        />
      </Card.Body>
    </Card.Root>
  )
}
