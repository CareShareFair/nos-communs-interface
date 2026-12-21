import { Box, Spinner, Text, useBreakpointValue } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { BookingsAgenda } from './BookingsAgenda'
import { BookingsCalendar } from './BookingsCalendar'
import { BookingsPlanning } from './BookingsPlanning'
import { addDays, weekStart } from './planningLayout'
import {
  type PlanningScopeVariables,
  usePlanningBookings,
} from './usePlanningBookings'

const AGENDA_DAYS = 28

type Props = {
  scopeVariables: PlanningScopeVariables
  mode: 'planning' | 'calendar'
  onOpen: (bookingId: string, trigger: HTMLElement) => void
}

/**
 * The bookings over time: a planning per material or a month calendar on a large screen, an
 * agenda of the days on a phone (for both).
 */
export const BookingsPlanningView = ({
  scopeVariables,
  mode,
  onOpen,
}: Props) => {
  const compact = useBreakpointValue({ base: true, md: false })

  if (compact) {
    return <PhoneAgenda scopeVariables={scopeVariables} onOpen={onOpen} />
  }
  return mode === 'calendar' ? (
    <BookingsCalendar scopeVariables={scopeVariables} onOpen={onOpen} />
  ) : (
    <BookingsPlanning scopeVariables={scopeVariables} onOpen={onOpen} />
  )
}

const PhoneAgenda = ({ scopeVariables, onOpen }: Omit<Props, 'mode'>) => {
  const { t } = useTranslation()
  const [start, setStart] = useState(() => weekStart(new Date()))
  const { bookings, truncated, initialLoading, error } = usePlanningBookings(
    scopeVariables,
    start,
    AGENDA_DAYS
  )

  if (error) return <Text>{t('global:error')}</Text>
  if (initialLoading) {
    return (
      <Box py={10} textAlign="center">
        <Spinner />
      </Box>
    )
  }
  return (
    <Box>
      <BookingsAgenda
        // A new window starts on its own first day (or today).
        key={start.toISOString()}
        bookings={bookings}
        windowStart={start}
        days={AGENDA_DAYS}
        onShift={(by) => setStart((current) => addDays(current, by * 7))}
        onToday={() => setStart(weekStart(new Date()))}
        onOpen={onOpen}
      />
      {truncated ? (
        <Text mt={2} fontSize="xs" color="fg.muted">
          {t('pooling.booking.listView.planning.truncated', {
            count: bookings.length,
          })}
        </Text>
      ) : null}
    </Box>
  )
}
