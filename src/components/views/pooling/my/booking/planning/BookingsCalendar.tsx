import {
  Box,
  Grid,
  HStack,
  IconButton,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuArrowDownLeft,
  LuArrowUpRight,
  LuChevronLeft,
  LuChevronRight,
} from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import { bookingStatusPalette } from '@/utils/booking/bookingStatus'

import { MaterialThumb } from './BookingWhoAvatar'
import {
  buildCalendar,
  type CalendarEvent,
  type CalendarMode,
  monthGrid,
} from './calendarLayout'
import { addDays, dayIndex, materialPicture } from './planningLayout'
import {
  type PlanningScopeVariables,
  usePlanningBookings,
} from './usePlanningBookings'

const SHOWN_PER_DAY = 3

type Props = {
  scopeVariables: PlanningScopeVariables
  onOpen: (bookingId: string, trigger: HTMLElement) => void
}

const eventPalette = (event: CalendarEvent, today: Date) => {
  if (event.occurrence?.returnedAt) {
    return bookingStatusPalette('returned')
  }
  const { status } = event.booking
  const endDate = event.occurrence?.endDate ?? event.booking.endDate
  const pickedUpAt = event.occurrence
    ? event.occurrence.pickedUpAt
    : event.booking.pickedUpAt
  const late =
    (status === 'confirmed' ||
      (status === 'counter_proposal' && Boolean(pickedUpAt))) &&
    dayIndex(today, new Date(endDate)) < 0
  return late ? 'red' : bookingStatusPalette(status)
}

/**
 * The bookings of a month: what leaves and comes back each day, or every booking over the days
 * it runs. While another month loads, the previous one stays on screen.
 */
export const BookingsCalendar = ({ scopeVariables, onOpen }: Props) => {
  const { t, i18n } = useTranslation()
  const today = useMemo(() => new Date(), [])
  const [month, setMonth] = useState({
    year: today.getFullYear(),
    month: today.getMonth(),
  })
  const [mode, setMode] = useState<CalendarMode>('events')
  const grid = monthGrid(month.year, month.month)
  const { bookings, truncated, initialLoading, refreshing, error } =
    usePlanningBookings(scopeVariables, grid.start, grid.days)
  const days = useMemo(
    () => buildCalendar(bookings, month.year, month.month, mode),
    [bookings, month, mode]
  )
  const title = new Intl.DateTimeFormat(i18n.language, {
    month: 'long',
    year: 'numeric',
  }).format(new Date(month.year, month.month, 1))
  const weekday = new Intl.DateTimeFormat(i18n.language, { weekday: 'short' })

  const shift = (by: number) =>
    setMonth(({ year, month: m }) => {
      const next = new Date(year, m + by, 1)
      return { year: next.getFullYear(), month: next.getMonth() }
    })

  return (
    <Box>
      <HStack justify="space-between" gap={3} wrap="wrap" mb={3}>
        <HStack gap={2}>
          <IconButton
            size="sm"
            variant="outline"
            aria-label={t('pooling.booking.listView.calendar.previous')}
            onClick={() => shift(-1)}
          >
            <LuChevronLeft />
          </IconButton>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              setMonth({ year: today.getFullYear(), month: today.getMonth() })
            }
          >
            {t('pooling.booking.listView.planning.today')}
          </Button>
          <IconButton
            size="sm"
            variant="outline"
            aria-label={t('pooling.booking.listView.calendar.next')}
            onClick={() => shift(1)}
          >
            <LuChevronRight />
          </IconButton>
          <Text
            fontWeight="semibold"
            textTransform="capitalize"
            aria-live="polite"
          >
            {title}
          </Text>
          {initialLoading || refreshing ? <Spinner size="xs" /> : null}
        </HStack>
        <HStack
          gap={0}
          borderWidth="1px"
          borderColor="border.emphasized"
          borderRadius="lg"
          p={0.5}
          role="group"
          aria-label={t('pooling.booking.listView.calendar.modeLabel')}
        >
          {(['events', 'span'] as const).map((key) => (
            <Box
              as="button"
              key={key}
              aria-pressed={mode === key}
              onClick={() => setMode(key)}
              px={3}
              py={1}
              borderRadius="md"
              fontSize="sm"
              bg={mode === key ? 'brand.400' : 'transparent'}
              color={mode === key ? 'gray.900' : 'fg'}
              _focusVisible={{
                outline: '2px solid',
                outlineColor: 'brand.400',
              }}
            >
              {t(`pooling.booking.listView.calendar.mode_${key}`)}
            </Box>
          ))}
        </HStack>
      </HStack>

      {error ? <Text mb={2}>{t('global:error')}</Text> : null}
      <Grid
        templateColumns="repeat(7, minmax(0, 1fr))"
        borderWidth="1px"
        borderColor="border.muted"
        borderRadius="xl"
        overflow="hidden"
      >
        {Array.from({ length: 7 }, (_, i) => (
          <Text
            key={i}
            px={2}
            py={1}
            fontSize="xs"
            color="fg.muted"
            textTransform="capitalize"
            borderBottomWidth="1px"
            borderColor="border.muted"
          >
            {weekday.format(addDays(grid.start, i))}
          </Text>
        ))}
        {days.map((day) => {
          const isToday = dayIndex(today, day.date) === 0
          const more = day.events.length - SHOWN_PER_DAY
          return (
            <Stack
              key={day.date.toISOString()}
              gap={1}
              p={1.5}
              minH="7rem"
              bg={day.inMonth ? undefined : 'bg.muted'}
              borderTopWidth="1px"
              borderLeftWidth="1px"
              borderColor="border.muted"
            >
              <Text
                alignSelf="flex-start"
                fontSize="xs"
                px={1.5}
                borderRadius="full"
                fontWeight={isToday ? 'bold' : 'normal'}
                bg={isToday ? 'brand.400' : undefined}
                color={isToday ? 'gray.900' : day.inMonth ? 'fg' : 'fg.subtle'}
              >
                {day.date.getDate()}
              </Text>
              {day.events.slice(0, SHOWN_PER_DAY).map((event) => (
                <CalendarChip
                  key={`${event.booking.id}:${event.occurrence?.id ?? ''}-${event.kind}`}
                  event={event}
                  palette={eventPalette(event, today)}
                  onOpen={onOpen}
                />
              ))}
              {more > 0 ? (
                <Text fontSize="xs" color="fg.muted" px={1}>
                  {t('pooling.booking.listView.calendar.more', { count: more })}
                </Text>
              ) : null}
            </Stack>
          )
        })}
      </Grid>
      {truncated ? (
        <Text mt={2} fontSize="xs" color="fg.muted">
          {t('pooling.booking.listView.planning.truncated', {
            count: bookings.length,
          })}
        </Text>
      ) : null}
      {mode === 'events' ? (
        <HStack gap={4} mt={3} fontSize="xs" color="fg.muted">
          <HStack gap={1}>
            <LuArrowUpRight aria-hidden />
            <Text>{t('pooling.booking.listView.calendar.pickup')}</Text>
          </HStack>
          <HStack gap={1}>
            <LuArrowDownLeft aria-hidden />
            <Text>{t('pooling.booking.listView.calendar.return')}</Text>
          </HStack>
        </HStack>
      ) : null}
    </Box>
  )
}

const CalendarChip = ({
  event,
  palette,
  onOpen,
}: {
  event: CalendarEvent
  palette: string
  onOpen: (bookingId: string, trigger: HTMLElement) => void
}) => {
  const { t } = useTranslation()
  const { booking, kind } = event
  const who = booking.circle?.name ?? booking.user?.fullname ?? ''
  const label = `${booking.material?.name ?? ''} · ${who}`
  return (
    <Box
      as="button"
      display="flex"
      alignItems="center"
      gap={1}
      w="full"
      px={1.5}
      py={0.5}
      borderRadius="sm"
      fontSize="xs"
      textAlign="left"
      bg={`${palette}.subtle`}
      color={`${palette}.fg`}
      borderWidth={booking.hasAvailabilityConflict ? '2px' : 0}
      borderStyle="dashed"
      borderColor="brand.500"
      title={label}
      aria-label={t(`pooling.booking.listView.calendar.chip_${kind}`, {
        label,
        status: t('pooling.booking.status', { context: booking.status }),
      })}
      onClick={(e: React.MouseEvent<HTMLElement>) =>
        onOpen(booking.id, e.currentTarget)
      }
      _focusVisible={{ outline: '2px solid', outlineColor: 'brand.400' }}
    >
      {kind === 'pickup' ? <LuArrowUpRight aria-hidden /> : null}
      {kind === 'return' ? <LuArrowDownLeft aria-hidden /> : null}
      <MaterialThumb src={materialPicture(booking)} />
      <Text as="span" lineClamp={1}>
        {label}
      </Text>
    </Box>
  )
}
