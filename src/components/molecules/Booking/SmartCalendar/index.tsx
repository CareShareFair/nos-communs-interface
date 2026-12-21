/**
 * SmartCalendar Component
 *
 * Custom calendar component with colored periods based on tariff breakdown.
 * Supports range selection with visual feedback for period types.
 */

import {
  Box,
  Collapsible,
  Grid,
  HStack,
  Icon,
  Text,
  VStack,
} from '@chakra-ui/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuInfo } from 'react-icons/lu'

import {
  AvailablePeriod,
  DateColorRange,
  DatePeriodInfo,
  getDatePeriodInfo,
  OperatingHours,
  PeriodColor,
} from '@/domain/booking/types'

import { CalendarHeader } from './CalendarHeader'
import { DayCell, DayCellState } from './DayCell'

// ============================================
// TYPES
// ============================================

interface SmartCalendarProps {
  /** Selected start date (ISO string) */
  startDate: string | null
  /** Selected end date (ISO string) */
  endDate: string | null
  /** Booked/unavailable dates */
  bookedDays?: Date[]
  /** Per-day availability map: key is "YYYY-MM-DD", value is { available, total } */
  dayAvailability?: Map<string, { available: number; total: number }>
  /** Per-hour availability map: key is "YYYY-MM-DD", inner key is hour, value is { available, total } */
  hourAvailability?: Map<
    string,
    Map<number, { available: number; total: number }>
  >
  /** Color ranges from period breakdown */
  colorRanges?: DateColorRange[]
  /** Number of months to display */
  monthsShown?: 1 | 2
  /** Date change handler */
  onDatesChange: (startDate: string | null, endDate: string | null) => void
  /** Locale for formatting */
  locale?: string
  /** Whether the calendar is read-only (disables interactions) */
  readOnly?: boolean
  /** Initial view date (ISO string YYYY-MM-DD). If not provided, defaults to current date */
  initialViewDate?: string | null
  /** Minimum view date (ISO string YYYY-MM-DD). Navigation will be limited to not go before this date */
  minViewDate?: string | null
  /** Maximum view date (ISO string YYYY-MM-DD). Navigation will be limited to not go after this date */
  maxViewDate?: string | null
  /** Requested quantity for the current selection (integer, shown in tooltip) */
  requestedQuantity?: number
  /** Fractional quantity accounting for sub-day selections (used for proportional orange bar and range check) */
  requestedFractionalQuantity?: number
  /**
   * When false, hides the inline “pick end date” help under the grid (avoids layout jump
   * in compact dialogs / embedded calendars).
   */
  showSelectEndDateHelp?: boolean
  /**
   * When true (default), recenters the visible month(s) whenever `initialViewDate` changes.
   * Set false when `initialViewDate` follows the selected start date — otherwise choosing a day
   * in the right-hand month snaps that month to the left.
   */
  syncViewToInitialDate?: boolean
  /** 0 = Sunday-first, 1 = Monday-first (default). */
  weekStartsOn?: 0 | 1
  /** Optional content rendered directly below the calendar grid (outside the gap-flex flow), so it sits flush against the calendar whether or not the end-date hint is visible. */
  footer?: React.ReactNode
  /** Date keys ("YYYY-MM-DD") of recurring occurrences with unresolved conflicts. */
  conflictDateKeys?: Set<string>
  /** Date keys ("YYYY-MM-DD") of recurring occurrences that are available with no conflict. */
  recurringOkDateKeys?: Set<string>
  /** Called when any day cell is clicked, even in readOnly mode. */
  onDaySelect?: (date: Date) => void
  /** First selectable day (local YYYY-MM-DD) from the min advance-booking delay. Earlier days are disabled. */
  minSelectableDate?: string | null
  /** Last selectable day (local YYYY-MM-DD) from the max advance-booking delay. Later days are disabled. */
  maxSelectableDate?: string | null
}

// ============================================
// HELPERS
// ============================================

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const WEEKDAYS_EN = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Get all days in a month grid (including padding days)
 */
const getMonthGrid = (year: number, month: number, weekStartsOn: 0 | 1 = 1) => {
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const daysInMonth = lastDay.getDate()

  const startPadding = (firstDay.getDay() - weekStartsOn + 7) % 7

  const grid: Array<{ day: number; isCurrentMonth: boolean; date: Date }> = []

  // Previous month padding
  const prevMonth = new Date(year, month, 0)
  const prevMonthDays = prevMonth.getDate()
  for (let i = startPadding - 1; i >= 0; i--) {
    grid.push({
      day: prevMonthDays - i,
      isCurrentMonth: false,
      date: new Date(year, month - 1, prevMonthDays - i),
    })
  }

  // Current month days
  for (let i = 1; i <= daysInMonth; i++) {
    grid.push({
      day: i,
      isCurrentMonth: true,
      date: new Date(year, month, i),
    })
  }

  // Next month padding to fill 6 rows
  const remaining = 42 - grid.length
  for (let i = 1; i <= remaining; i++) {
    grid.push({
      day: i,
      isCurrentMonth: false,
      date: new Date(year, month + 1, i),
    })
  }

  return grid
}

/**
 * Format date to local date string (YYYY-MM-DD)
 * Uses local timezone to avoid UTC conversion issues
 */
const toDateString = (date: Date): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Check if two dates are the same day
 */
const isSameDay = (d1: Date, d2: Date): boolean => {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  )
}

/**
 * Normalize a date to midnight (ignores time component)
 */
const normalizeDate = (date: Date): Date => {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

/**
 * Check if date is within range (normalized comparison)
 */
const isInRange = (
  date: Date,
  start: Date | null,
  end: Date | null
): boolean => {
  if (!start || !end) return false
  const d = normalizeDate(date)
  const s = normalizeDate(start)
  const e = normalizeDate(end)
  return d >= s && d <= e
}

/**
 * Get period color for a specific date
 * Uses normalized comparison to handle timezone differences
 */
const getColorForDate = (
  date: Date,
  colorRanges: DateColorRange[]
): PeriodColor | null => {
  const normalizedDate = normalizeDate(date)

  for (const range of colorRanges) {
    if (normalizedDate >= range.startDate && normalizedDate <= range.endDate) {
      return range.color
    }
  }
  return null
}

// ============================================
// MONTH GRID COMPONENT
// ============================================

interface MonthGridProps {
  year: number
  month: number
  startDate: Date | null
  endDate: Date | null
  hoverDate: Date | null
  bookedDays: Date[]
  dayAvailability?: Map<string, { available: number; total: number }>
  hourAvailability?: Map<
    string,
    Map<number, { available: number; total: number }>
  >
  colorRanges: DateColorRange[]
  conflictDateKeys?: Set<string>
  recurringOkDateKeys?: Set<string>
  locale: string
  onDayClick: (date: Date) => void
  onDayHover: (date: Date) => void
  onDayLeave: () => void
  onReadOnlyDayClick?: (date: Date) => void
  readOnly?: boolean
  requestedQuantity?: number
  requestedFractionalQuantity?: number
  weekStartsOn?: 0 | 1
  minSelectableDate?: string | null
  maxSelectableDate?: string | null
}

const MonthGrid = ({
  year,
  month,
  startDate,
  endDate,
  hoverDate,
  bookedDays,
  dayAvailability,
  hourAvailability,
  colorRanges,
  conflictDateKeys,
  recurringOkDateKeys,
  locale,
  onDayClick,
  onDayHover,
  onDayLeave,
  onReadOnlyDayClick,
  readOnly = false,
  requestedQuantity,
  requestedFractionalQuantity,
  weekStartsOn = 1,
  minSelectableDate,
  maxSelectableDate,
}: MonthGridProps) => {
  const { t } = useTranslation()
  const grid = useMemo(
    () => getMonthGrid(year, month, weekStartsOn),
    [year, month, weekStartsOn]
  )
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // Advance-booking delay bounds (local midnight), dates outside are disabled
  const minSelectableBound = useMemo(() => {
    if (!minSelectableDate) return null
    const [y, m, d] = minSelectableDate.split('-').map(Number)
    return new Date(y, m - 1, d)
  }, [minSelectableDate])
  const maxSelectableBound = useMemo(() => {
    if (!maxSelectableDate) return null
    const [y, m, d] = maxSelectableDate.split('-').map(Number)
    return new Date(y, m - 1, d)
  }, [maxSelectableDate])

  // Reason shown (tooltip + aria-label) on days disabled by the
  // advance-booking delay window; past days get no explanation.
  const getDelayExplanation = useCallback(
    (date: Date): string | null => {
      if (date < today) return null

      const formatBoundDate = (bound: Date): string =>
        new Intl.DateTimeFormat(locale, {
          day: 'numeric',
          month: 'long',
          ...(bound.getFullYear() !== today.getFullYear()
            ? { year: 'numeric' as const }
            : {}),
        }).format(bound)

      if (minSelectableBound && date < minSelectableBound) {
        return t('pooling.booking.calendar.delayWindow.beforeMin', {
          count: Math.round(
            (minSelectableBound.getTime() - today.getTime()) / DAY_MS
          ),
          date: formatBoundDate(minSelectableBound),
        })
      }
      if (maxSelectableBound && date > maxSelectableBound) {
        return t('pooling.booking.calendar.delayWindow.afterMax', {
          count: Math.round(
            (maxSelectableBound.getTime() - today.getTime()) / DAY_MS
          ),
          date: formatBoundDate(maxSelectableBound),
        })
      }
      return null
    },
    [today, minSelectableBound, maxSelectableBound, locale, t]
  )

  // Single-day selection: only start date set, or start === end
  const isSingleDaySelection = !!(
    startDate &&
    (!endDate || isSameDay(startDate, endDate))
  )

  const baseWeekdays = locale.startsWith('fr') ? WEEKDAYS : WEEKDAYS_EN
  const weekdays =
    weekStartsOn === 0
      ? [baseWeekdays[6], ...baseWeekdays.slice(0, 6)]
      : baseWeekdays

  // Returns true if the day has at least one hour slot with enough availability,
  // or falls back to day-level availability when no per-hour data exists.
  const isDayAvailableForQuantity = useCallback(
    (dateKey: string, qty: number): boolean => {
      const dayHourMap = hourAvailability?.get(dateKey)
      if (dayHourMap && dayHourMap.size > 0) {
        for (const { available } of dayHourMap.values()) {
          if (available >= qty) return true
        }
        return false
      }
      const avail = dayAvailability?.get(dateKey)
      if (avail) return avail.available >= qty
      return true
    },
    [hourAvailability, dayAvailability]
  )

  const getDayState = useCallback(
    (date: Date, isCurrentMonth: boolean): DayCellState => {
      const dateKey = toDateString(date)
      const availability = dayAvailability?.get(dateKey)

      // Fully booked: never selectable (no availability at all, regardless of quantity)
      if (availability && availability.available <= 0) return 'booked'
      if (!availability && bookedDays.some((bd) => isSameDay(bd, date))) {
        return 'booked'
      }

      // Check if past
      if (date < today) {
        return 'disabled'
      }

      // Outside the advance-booking delay window (COM-194)
      if (minSelectableBound && date < minSelectableBound) {
        return 'disabled'
      }
      if (maxSelectableBound && date > maxSelectableBound) {
        return 'disabled'
      }

      // Check if not current month
      if (!isCurrentMonth) {
        return 'disabled'
      }

      // Selection takes precedence over partially_booked (so selected days show selection styling + progress bar)
      if (startDate && isSameDay(date, startDate)) {
        return 'start'
      }
      if (endDate && isSameDay(date, endDate)) {
        return 'end'
      }
      if (isInRange(date, startDate, endDate)) {
        return 'selected'
      }

      // Check hover state (for selection preview) - only show when range is valid
      if (startDate && !endDate && hoverDate) {
        const previewStart = startDate < hoverDate ? startDate : hoverDate
        const previewEnd = startDate < hoverDate ? hoverDate : startDate
        if (isInRange(date, previewStart, previewEnd)) {
          const qty = requestedQuantity ?? 1
          const rangeValid =
            !dayAvailability ||
            dayAvailability.size === 0 ||
            (() => {
              const current = new Date(previewStart)
              current.setHours(0, 0, 0, 0)
              const endNorm = new Date(previewEnd)
              endNorm.setHours(0, 0, 0, 0)
              while (current <= endNorm) {
                const key = toDateString(current)
                if (!isDayAvailableForQuantity(key, qty)) return false
                current.setDate(current.getDate() + 1)
              }
              return true
            })()
          if (rangeValid) return 'hover'
        }
      }

      // Partially booked (some instances available)
      if (availability && availability.available < availability.total) {
        return 'partially_booked'
      }

      return 'normal'
    },
    [
      bookedDays,
      dayAvailability,
      today,
      startDate,
      endDate,
      hoverDate,
      requestedQuantity,
      requestedFractionalQuantity,
      isDayAvailableForQuantity,
      minSelectableBound,
      maxSelectableBound,
    ]
  )

  return (
    <Box>
      {/* Weekday headers */}
      <Grid templateColumns="repeat(7, 1fr)" gap={0} mb={1}>
        {weekdays.map((day, i) => (
          <Text
            key={i}
            fontSize="xs"
            fontWeight="medium"
            color="gray.500"
            textAlign="center"
            py={1}
          >
            {day}
          </Text>
        ))}
      </Grid>

      {/* Day grid */}
      <Grid templateColumns="repeat(7, 1fr)" columnGap={0} rowGap="3px">
        {grid.map(({ day, isCurrentMonth, date }, index) => {
          if (!isCurrentMonth) {
            return <Box key={index} pt="100%" />
          }

          const state = getDayState(date, isCurrentMonth)
          const disabledExplanation =
            state === 'disabled' ? getDelayExplanation(date) : null
          const color =
            colorRanges.length > 0 ? getColorForDate(date, colorRanges) : null
          const periodInfo =
            colorRanges.length > 0 ? getDatePeriodInfo(date, colorRanges) : null
          const dateKey = toDateString(date)
          const availInfo = dayAvailability?.get(dateKey) ?? null

          return (
            <DayCell
              key={index}
              day={day}
              state={state}
              periodColor={color}
              periodInfo={periodInfo}
              availabilityInfo={availInfo}
              requestedQuantity={
                isInRange(date, startDate, endDate) || color !== null
                  ? requestedQuantity
                  : undefined
              }
              requestedFractionalQuantity={
                isInRange(date, startDate, endDate) || color !== null
                  ? (requestedFractionalQuantity ?? requestedQuantity)
                  : undefined
              }
              isCurrentMonth={isCurrentMonth}
              isToday={isSameDay(date, today)}
              isConflict={conflictDateKeys?.has(dateKey) ?? false}
              isRecurringOk={recurringOkDateKeys?.has(dateKey) ?? false}
              isSingleDaySelection={isSingleDaySelection}
              disabledExplanation={disabledExplanation}
              onClick={
                readOnly
                  ? onReadOnlyDayClick
                    ? () => onReadOnlyDayClick(date)
                    : undefined
                  : () => onDayClick(date)
              }
              onHover={readOnly ? undefined : () => onDayHover(date)}
              onLeave={readOnly ? undefined : onDayLeave}
            />
          )
        })}
      </Grid>
    </Box>
  )
}

// ============================================
// MAIN COMPONENT
// ============================================

export const SmartCalendar = ({
  startDate,
  endDate,
  bookedDays = [],
  dayAvailability,
  hourAvailability,
  colorRanges = [],
  conflictDateKeys,
  recurringOkDateKeys,
  monthsShown = 2,
  onDatesChange,
  locale = 'fr-FR',
  readOnly = false,
  initialViewDate,
  minViewDate,
  maxViewDate,
  requestedQuantity,
  requestedFractionalQuantity,
  showSelectEndDateHelp = true,
  syncViewToInitialDate = true,
  weekStartsOn = 1,
  footer,
  onDaySelect,
  minSelectableDate,
  maxSelectableDate,
}: SmartCalendarProps) => {
  const { t, i18n } = useTranslation()
  const effectiveLocale = locale || i18n.language

  // Parse initial view date
  const parsedInitialViewDate = useMemo(() => {
    if (initialViewDate) {
      const [year, month, day] = initialViewDate.split('-').map(Number)
      return new Date(year, month - 1, day)
    }
    return new Date()
  }, [initialViewDate])

  // Parse min/max view dates
  const parsedMinViewDate = useMemo(() => {
    if (minViewDate) {
      const [year, month, day] = minViewDate.split('-').map(Number)
      return new Date(year, month - 1, day)
    }
    return null
  }, [minViewDate])

  const parsedMaxViewDate = useMemo(() => {
    if (maxViewDate) {
      const [year, month, day] = maxViewDate.split('-').map(Number)
      return new Date(year, month - 1, day)
    }
    return null
  }, [maxViewDate])

  // Current visible months - initialize with initialViewDate or current date
  const [viewDate, setViewDate] = useState(() => parsedInitialViewDate)
  const [hoverDate, setHoverDate] = useState<Date | null>(null)

  // Update viewDate when initialViewDate changes (optional: off when initial tracks selection)
  useEffect(() => {
    if (!syncViewToInitialDate) return
    setViewDate(parsedInitialViewDate)
  }, [parsedInitialViewDate, syncViewToInitialDate])

  // Parse dates from string to local Date objects
  // Format expected: "YYYY-MM-DD"
  const parsedStartDate = useMemo(() => {
    if (!startDate) return null
    const [year, month, day] = startDate.split('-').map(Number)
    return new Date(year, month - 1, day)
  }, [startDate])

  const parsedEndDate = useMemo(() => {
    if (!endDate) return null
    const [year, month, day] = endDate.split('-').map(Number)
    return new Date(year, month - 1, day)
  }, [endDate])

  // Navigation handlers with limits
  const handlePrevMonth = useCallback(() => {
    setViewDate((d) => {
      const prevMonth = new Date(d.getFullYear(), d.getMonth() - 1, 1)
      // Check if we can go back (respect minViewDate if provided)
      if (parsedMinViewDate) {
        const minMonth = new Date(
          parsedMinViewDate.getFullYear(),
          parsedMinViewDate.getMonth(),
          1
        )
        if (prevMonth < minMonth) {
          return d // Don't change if we would go before min
        }
      }
      return prevMonth
    })
  }, [parsedMinViewDate])

  const handleNextMonth = useCallback(() => {
    setViewDate((d) => {
      const nextMonth = new Date(d.getFullYear(), d.getMonth() + 1, 1)
      // Check if we can go forward (respect maxViewDate if provided)
      if (parsedMaxViewDate) {
        const maxMonth = new Date(
          parsedMaxViewDate.getFullYear(),
          parsedMaxViewDate.getMonth(),
          1
        )
        // Check if the last month we would show would go beyond max
        const lastMonthToShow = new Date(
          nextMonth.getFullYear(),
          nextMonth.getMonth() + monthsShown - 1,
          1
        )
        if (lastMonthToShow > maxMonth) {
          return d // Don't change if we would go after max
        }
      }
      return nextMonth
    })
  }, [parsedMaxViewDate, monthsShown])

  // Returns true if the day has at least one hour slot with enough availability,
  // or falls back to day-level availability when no per-hour data exists.
  const isDayAvailableForQuantity = useCallback(
    (dateKey: string, qty: number): boolean => {
      const dayHourMap = hourAvailability?.get(dateKey)
      if (dayHourMap && dayHourMap.size > 0) {
        for (const { available } of dayHourMap.values()) {
          if (available >= qty) return true
        }
        return false
      }
      const avail = dayAvailability?.get(dateKey)
      if (avail) return avail.available >= qty
      return true
    },
    [hourAvailability, dayAvailability]
  )

  // Check if a date range has sufficient availability (no fully blocked days in range)
  const isRangeAvailable = useCallback(
    (start: Date, end: Date): boolean => {
      if (!dayAvailability || dayAvailability.size === 0) return true
      const qty = requestedQuantity ?? 1
      const current = new Date(start)
      current.setHours(0, 0, 0, 0)
      const endNorm = new Date(end)
      endNorm.setHours(0, 0, 0, 0)
      while (current <= endNorm) {
        const key = toDateString(current)
        if (!isDayAvailableForQuantity(key, qty)) return false
        current.setDate(current.getDate() + 1)
      }
      return true
    },
    [dayAvailability, requestedQuantity, isDayAvailableForQuantity]
  )

  // Day click handler for range selection
  const handleDayClick = useCallback(
    (date: Date) => {
      if (readOnly) return
      const dateStr = toDateString(date)

      if (!parsedStartDate || (parsedStartDate && parsedEndDate)) {
        // Start new selection - validate start date has at least one available slot
        if (!isDayAvailableForQuantity(dateStr, requestedQuantity ?? 1)) return
        onDatesChange(dateStr, null)
      } else {
        // Complete selection - validate entire range
        const rangeStart = date < parsedStartDate ? date : parsedStartDate
        const rangeEnd = date < parsedStartDate ? parsedStartDate : date
        if (!isRangeAvailable(rangeStart, rangeEnd)) return
        if (date < parsedStartDate) {
          onDatesChange(dateStr, toDateString(parsedStartDate))
        } else {
          onDatesChange(toDateString(parsedStartDate), dateStr)
        }
      }
    },
    [
      parsedStartDate,
      parsedEndDate,
      onDatesChange,
      readOnly,
      dayAvailability,
      requestedQuantity,
      isRangeAvailable,
    ]
  )

  // Hover handler for preview
  const handleDayHover = useCallback(
    (date: Date) => {
      if (readOnly) return
      setHoverDate(date)
    },
    [readOnly]
  )

  const handleDayLeave = useCallback(() => {
    setHoverDate(null)
  }, [])

  // Calculate months to display
  const months = useMemo(() => {
    const result = []
    for (let i = 0; i < monthsShown; i++) {
      const d = new Date(viewDate.getFullYear(), viewDate.getMonth() + i, 1)
      result.push({ year: d.getFullYear(), month: d.getMonth() })
    }
    return result
  }, [viewDate, monthsShown])

  // Check if we can go back
  const canGoPrev = useMemo(() => {
    if (parsedMinViewDate) {
      const minMonth = new Date(
        parsedMinViewDate.getFullYear(),
        parsedMinViewDate.getMonth(),
        1
      )
      const currentMonth = new Date(
        viewDate.getFullYear(),
        viewDate.getMonth(),
        1
      )
      return currentMonth > minMonth
    }
    // Default behavior: don't allow past current month
    const now = new Date()
    return (
      viewDate.getFullYear() > now.getFullYear() ||
      (viewDate.getFullYear() === now.getFullYear() &&
        viewDate.getMonth() > now.getMonth())
    )
  }, [viewDate, parsedMinViewDate])

  // Check if we can go forward
  const canGoNext = useMemo(() => {
    if (parsedMaxViewDate) {
      const maxMonth = new Date(
        parsedMaxViewDate.getFullYear(),
        parsedMaxViewDate.getMonth(),
        1
      )
      // Check if the last month we would show would go beyond max
      const lastMonthToShow = new Date(
        viewDate.getFullYear(),
        viewDate.getMonth() + monthsShown,
        1
      )
      return lastMonthToShow <= maxMonth
    }
    return true // No limit, can always go forward
  }, [viewDate, parsedMaxViewDate, monthsShown])

  return (
    <Box>
      {/* Calendar grids — in their own VStack so internal spacing is unaffected */}
      <VStack gap={4} align="stretch">
        <HStack
          gap={4}
          align="start"
          flexDir={{ base: 'column', md: monthsShown > 1 ? 'row' : 'column' }}
        >
          {months.map(({ year, month }, index) => (
            <Box key={`${year}-${month}`} flex={1} minW="280px">
              <CalendarHeader
                year={year}
                month={month}
                locale={effectiveLocale}
                onPrevMonth={index === 0 ? handlePrevMonth : () => {}}
                onNextMonth={
                  index === months.length - 1 ? handleNextMonth : () => {}
                }
                disablePrev={index !== 0 || !canGoPrev}
                disableNext={index !== months.length - 1 || !canGoNext}
              />
              <MonthGrid
                year={year}
                month={month}
                startDate={parsedStartDate}
                endDate={parsedEndDate}
                hoverDate={hoverDate}
                bookedDays={bookedDays}
                dayAvailability={dayAvailability}
                hourAvailability={hourAvailability}
                colorRanges={colorRanges}
                conflictDateKeys={conflictDateKeys}
                recurringOkDateKeys={recurringOkDateKeys}
                locale={effectiveLocale}
                onDayClick={handleDayClick}
                onDayHover={handleDayHover}
                onDayLeave={handleDayLeave}
                onReadOnlyDayClick={onDaySelect}
                readOnly={readOnly}
                requestedQuantity={requestedQuantity}
                requestedFractionalQuantity={requestedFractionalQuantity}
                weekStartsOn={weekStartsOn}
                minSelectableDate={minSelectableDate}
                maxSelectableDate={maxSelectableDate}
              />
            </Box>
          ))}
        </HStack>
      </VStack>

      {/* Help message — outside the VStack so it doesn't contribute flex gap when closed */}
      {showSelectEndDateHelp ? (
        <Collapsible.Root
          open={!!(parsedStartDate && !parsedEndDate && !readOnly)}
        >
          <Collapsible.Content>
            <Box
              mt={3}
              p={3}
              bg="brand.50"
              _dark={{ bg: 'brand.900/20' }}
              borderRadius="md"
              borderLeft="4px solid"
              borderLeftColor="brand.400"
            >
              <HStack gap={2}>
                <Icon color="brand.fg">
                  <LuInfo />
                </Icon>
                <Text
                  fontSize="sm"
                  color="brand.700"
                  _dark={{ color: 'brand.fg' }}
                >
                  {t('pooling.booking.calendar.selectEndDate.help')}
                </Text>
              </HStack>
            </Box>
          </Collapsible.Content>
        </Collapsible.Root>
      ) : null}

      {/* Footer slot — flush against the calendar, no gap from flex layout */}
      {footer}
    </Box>
  )
}

export default SmartCalendar
