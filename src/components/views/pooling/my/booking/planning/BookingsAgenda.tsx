import { Box, HStack, IconButton, Stack, Text } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu'

import { BookingStatusBadge } from '@/components/molecules/Booking/BookingStatusBadge'
import { Button } from '@/components/ui/button'

import {
  addDays,
  agendaOfDay,
  dayIndex,
  type PlanningBooking,
} from './planningLayout'

type Props = {
  bookings: PlanningBooking[]
  windowStart: Date
  days: number
  onShift: (weeks: number) => void
  onToday: () => void
  onOpen: (bookingId: string, trigger: HTMLElement) => void
}

/**
 * The planning on a phone: a strip of days, and for the day picked what goes out, what comes
 * back and the requests starting then.
 */
export const BookingsAgenda = ({
  bookings,
  windowStart,
  days,
  onShift,
  onToday,
  onOpen,
}: Props) => {
  const { t, i18n } = useTranslation()
  const today = new Date()
  const initial = Math.min(Math.max(0, dayIndex(windowStart, today)), days - 1)
  const [picked, setPicked] = useState(initial)
  const day = addDays(windowStart, picked)
  const agenda = agendaOfDay(bookings, day)
  const weekday = new Intl.DateTimeFormat(i18n.language, { weekday: 'short' })
  const long = new Intl.DateTimeFormat(i18n.language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  const busy = (i: number) => {
    const { pickups, returns, requests } = agendaOfDay(
      bookings,
      addDays(windowStart, i)
    )
    return pickups.length + returns.length + requests.length
  }

  const sections = [
    { key: 'pickups', items: agenda.pickups },
    { key: 'returns', items: agenda.returns },
    { key: 'requests', items: agenda.requests },
  ] as const

  return (
    <Stack gap={4}>
      <HStack justify="space-between">
        <IconButton
          size="sm"
          variant="outline"
          aria-label={t('pooling.booking.listView.planning.previous')}
          onClick={() => onShift(-1)}
        >
          <LuChevronLeft />
        </IconButton>
        <Button size="sm" variant="outline" onClick={onToday}>
          {t('pooling.booking.listView.planning.today')}
        </Button>
        <IconButton
          size="sm"
          variant="outline"
          aria-label={t('pooling.booking.listView.planning.next')}
          onClick={() => onShift(1)}
        >
          <LuChevronRight />
        </IconButton>
      </HStack>
      <HStack
        gap={2}
        overflowX="auto"
        pb={1}
        css={{
          scrollbarWidth: 'none',
          '&::-webkit-scrollbar': { display: 'none' },
        }}
        role="group"
        aria-label={t('pooling.booking.listView.planning.days')}
      >
        {Array.from({ length: days }, (_, i) => {
          const date = addDays(windowStart, i)
          const active = i === picked
          const count = busy(i)
          return (
            <Box
              as="button"
              key={i}
              aria-pressed={active}
              aria-current={dayIndex(date, today) === 0 ? 'date' : undefined}
              aria-label={`${long.format(date)}${
                count
                  ? ` — ${t('pooling.booking.listView.planning.dayCount', { count })}`
                  : ''
              }`}
              onClick={() => setPicked(i)}
              flexShrink={0}
              w={12}
              py={2}
              borderRadius="lg"
              borderWidth="1px"
              borderColor={active ? 'brand.400' : 'border.muted'}
              bg={active ? 'brand.400' : 'transparent'}
              color={active ? 'gray.900' : 'fg'}
              textAlign="center"
            >
              <Text fontSize="xs">{weekday.format(date)}</Text>
              <Text fontWeight="bold">{date.getDate()}</Text>
              <Box
                mx="auto"
                mt={1}
                w={1.5}
                h={1.5}
                borderRadius="full"
                bg={count ? (active ? 'gray.900' : 'brand.400') : 'transparent'}
                aria-hidden
              />
            </Box>
          )
        })}
      </HStack>

      <Text fontWeight="semibold" textTransform="capitalize">
        {long.format(day)}
      </Text>

      {sections.every((section) => section.items.length === 0) ? (
        <Text color="fg.muted">
          {t('pooling.booking.listView.planning.nothingThatDay')}
        </Text>
      ) : (
        sections.map((section) =>
          section.items.length > 0 ? (
            <Box key={section.key}>
              <Text
                fontSize="xs"
                fontWeight="bold"
                textTransform="uppercase"
                letterSpacing="wider"
                color="fg.subtle"
                mb={2}
              >
                {t(`pooling.booking.listView.planning.agenda.${section.key}`)}
              </Text>
              <Stack gap={2}>
                {section.items.map((booking) => (
                  <Box
                    as="button"
                    key={`${booking.id}:${booking.startDate}`}
                    textAlign="left"
                    borderWidth="1px"
                    borderColor={
                      booking.hasAvailabilityConflict
                        ? 'purple.500'
                        : 'border.muted'
                    }
                    borderStyle={
                      booking.hasAvailabilityConflict ? 'dashed' : 'solid'
                    }
                    borderRadius="xl"
                    px={3}
                    py={2}
                    onClick={(event) =>
                      onOpen(booking.id, event.currentTarget as HTMLElement)
                    }
                  >
                    <HStack justify="space-between" gap={2}>
                      <Box minW={0}>
                        <Text fontWeight="medium" lineClamp={1}>
                          {booking.material?.name}
                        </Text>
                        <Text fontSize="sm" color="fg.muted" lineClamp={1}>
                          {booking.circle?.name ?? booking.user?.fullname}
                        </Text>
                      </Box>
                      <BookingStatusBadge status={booking.status} size="sm" />
                    </HStack>
                  </Box>
                ))}
              </Stack>
            </Box>
          ) : null
        )
      )}
    </Stack>
  )
}
