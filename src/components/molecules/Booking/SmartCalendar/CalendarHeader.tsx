/**
 * CalendarHeader Component
 *
 * Navigation header for the calendar with month/year display
 * and previous/next month buttons.
 */

import { Box, HStack, IconButton, Text } from '@chakra-ui/react'
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu'

// ============================================
// TYPES
// ============================================

interface CalendarHeaderProps {
  /** Current month (0-11) */
  month: number
  /** Current year */
  year: number
  /** Go to previous month */
  onPrevMonth: () => void
  /** Go to next month */
  onNextMonth: () => void
  /** Locale for month name */
  locale?: string
  /** Disable previous navigation */
  disablePrev?: boolean
  /** Disable next navigation */
  disableNext?: boolean
}

// ============================================
// MAIN COMPONENT
// ============================================

export const CalendarHeader = ({
  month,
  year,
  onPrevMonth,
  onNextMonth,
  locale = 'fr-FR',
  disablePrev = false,
  disableNext = false,
}: CalendarHeaderProps) => {
  const monthName = new Date(year, month).toLocaleDateString(locale, {
    month: 'long',
  })

  return (
    <HStack justify="space-between" px={2} py={3}>
      <IconButton
        aria-label="Previous month"
        variant="ghost"
        size="sm"
        onClick={onPrevMonth}
        disabled={disablePrev}
      >
        <LuChevronLeft />
      </IconButton>

      <Text
        fontWeight="semibold"
        fontSize="md"
        textTransform="capitalize"
        minW="150px"
        textAlign="center"
      >
        {monthName} {year}
      </Text>

      <IconButton
        aria-label="Next month"
        variant="ghost"
        size="sm"
        onClick={onNextMonth}
        disabled={disableNext}
      >
        <LuChevronRight />
      </IconButton>
    </HStack>
  )
}

export default CalendarHeader
