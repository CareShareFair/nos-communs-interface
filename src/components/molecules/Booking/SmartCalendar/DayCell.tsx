/**
 * DayCell Component
 *
 * A single day cell in the calendar grid.
 * Displays the day number with color coding based on period type.
 */

import { Box, Center, HStack, Text } from '@chakra-ui/react'
import { moneyFormat } from '@utils/money'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuDot, LuTriangleAlert } from 'react-icons/lu'

import { Tooltip } from '@/components/ui/tooltip'
import {
  DatePeriodInfo,
  getPeriodTypeLabelKey,
  PeriodColor,
} from '@/domain/booking/types'

import {
  getMarkerBg,
  getMarkerRing,
  getPeriodMarkerColor,
  getTextColor,
  SELECTION_BAND_BG,
} from './dayCellColors'

// ============================================
// TYPES
// ============================================

export type DayCellState =
  | 'normal' // Regular selectable day
  | 'selected' // Day is part of selection
  | 'start' // Start of selection range
  | 'end' // End of selection range
  | 'hover' // Mouse hover on selectable day
  | 'disabled' // Past date or unavailable
  | 'booked' // Fully booked (no instances left)
  | 'partially_booked' // Some instances still available

interface DayCellProps {
  /** Day number (1-31) */
  day: number
  /** Cell state */
  state: DayCellState
  /** Color from period breakdown (optional) */
  periodColor?: PeriodColor | null
  /** Period info for tooltip (optional) */
  periodInfo?: DatePeriodInfo | null
  /** Availability info for tooltip on partially/fully booked days */
  availabilityInfo?: { available: number; total: number } | null
  /** Requested quantity when day is in selection (integer, for tooltip display) */
  requestedQuantity?: number
  /** Fractional requested quantity accounting for sub-day duration (for proportional orange bar) */
  requestedFractionalQuantity?: number
  /** Click handler */
  onClick?: () => void
  /** Hover handler */
  onHover?: () => void
  /** Leave handler */
  onLeave?: () => void
  /** Whether this day is in the current month */
  isCurrentMonth?: boolean
  /** Whether this is today */
  isToday?: boolean
  /** Whether this date has an unresolved recurring conflict */
  isConflict?: boolean
  /** Whether the current selection is a single day (not a range), used for border radius styling */
  isSingleDaySelection?: boolean
  /** Whether this date is an available (non-conflict) recurring occurrence */
  isRecurringOk?: boolean
  /**
   * Human-readable reason why a disabled day cannot be booked (advance-booking
   * delay window). When set on a disabled day, the cell gets a distinct
   * "blocked window" style, becomes keyboard-focusable, and exposes the reason
   * via tooltip (hover + focus) and aria-label.
   */
  disabledExplanation?: string | null
}

// ============================================
// MAIN COMPONENT
// ============================================

export const DayCell = ({
  day,
  state,
  periodColor,
  periodInfo,
  availabilityInfo,
  requestedQuantity,
  requestedFractionalQuantity,
  onClick,
  onHover,
  onLeave,
  isCurrentMonth = true,
  isToday = false,
  isConflict = false,
  isSingleDaySelection = false,
  isRecurringOk = false,
  disabledExplanation,
}: DayCellProps) => {
  const { t, i18n } = useTranslation()
  const isSelectable = state !== 'disabled' && state !== 'booked'
  const isDelayDisabled = state === 'disabled' && !!disabledExplanation
  const isInSelection =
    state === 'selected' || state === 'start' || state === 'end'
  const isStartOrEnd = state === 'start' || state === 'end'
  // True when the day falls inside a recurring period overlay (colorRanges)
  const isInPeriod = periodColor != null
  const markerRing = getMarkerRing({ state, periodColor })

  // Background color logic
  const getBgColor = () => {
    if (state === 'disabled')
      return isDelayDisabled ? 'gray.100' : 'transparent'
    if (state === 'booked') return 'red.50'
    if (isInSelection && periodColor) return periodColor.bgLight
    if (isInSelection) return SELECTION_BAND_BG
    if (isConflict) return 'orange.100'
    if (isRecurringOk) return 'green.100'
    // Apply period color on both normal and partially_booked days (progress bar renders on top)
    if (periodColor && (state === 'normal' || state === 'partially_booked'))
      return periodColor.bgLight
    if (state === 'hover') return 'brand.100'
    return 'transparent'
  }

  // Striped pattern for fully booked days (red) and delay-window days (gray)
  const getBackgroundImage = () => {
    if (state === 'booked') {
      return 'repeating-linear-gradient(117deg, transparent, transparent 3px, rgba(239, 68, 68, 0.2) 3px, rgba(239, 68, 68, 0.2) 6px)'
    }
    if (isDelayDisabled) {
      return 'repeating-linear-gradient(117deg, transparent, transparent 3px, rgba(113, 128, 150, 0.18) 3px, rgba(113, 128, 150, 0.18) 6px)'
    }
    return undefined
  }

  // Progress bar for partially booked: red = reserved, orange = user selection, gray = available
  const showProgressBar =
    availabilityInfo &&
    availabilityInfo.total > 0 &&
    (state === 'partially_booked' ||
      ((isInSelection || isInPeriod) &&
        availabilityInfo.available < availabilityInfo.total))
  const { reservedPercent, orangePercent } = (() => {
    if (!showProgressBar || !availabilityInfo)
      return { reservedPercent: 0, orangePercent: 0 }
    const { available, total } = availabilityInfo
    const reserved = total - available
    const reservedPercent = (reserved / total) * 100
    // Use fractional quantity for proportional orange bar on sub-day selections
    const effectiveFractionalQty =
      requestedFractionalQuantity ?? requestedQuantity
    const userReserved =
      (isInSelection || isInPeriod) && effectiveFractionalQty != null
        ? Math.min(effectiveFractionalQty, available)
        : 0
    const orangePercent = (userReserved / total) * 100
    return { reservedPercent, orangePercent }
  })()

  // Border radius for selection band styling
  const getBorderRadius = () => {
    if (state === 'start' && isSingleDaySelection) return '8px'
    if (state === 'start') return '8px 0 0 8px'
    if (state === 'end') return '0 8px 8px 0'
    if (state === 'selected') return 0
    if (isConflict && !isInSelection) return '8px'
    if (isRecurringOk && !isInSelection) return '8px'
    if (isInPeriod && !isInSelection) return '8px'
    return 0
  }

  // Tooltip content
  const tooltipContent = useMemo(() => {
    if (isDelayDisabled) {
      return <Text fontSize="xs">{disabledExplanation}</Text>
    }
    if (
      (state === 'booked' || state === 'partially_booked') &&
      availabilityInfo
    ) {
      return (
        <Text fontSize="xs">
          {t('pooling.booking.calendar.availabilityTooltip', {
            available: Math.floor(availabilityInfo.available),
            total: availabilityInfo.total,
          })}
        </Text>
      )
    }
    if (periodInfo) {
      const effectiveQty =
        isInSelection &&
        requestedQuantity != null &&
        requestedQuantity > 0 &&
        availabilityInfo
          ? Math.min(requestedQuantity, availabilityInfo.available)
          : isInSelection && requestedQuantity != null && requestedQuantity > 0
            ? requestedQuantity
            : 0
      const quantitySuffix = effectiveQty > 0 ? ` ×${effectiveQty}` : ''
      return (
        <HStack gap={2}>
          <Box
            w={2}
            h={2}
            borderRadius="full"
            bg={getPeriodMarkerColor(periodInfo.color)}
          />
          <Text fontSize="xs">
            {t(getPeriodTypeLabelKey(periodInfo.periodType))}
          </Text>
          <Text fontSize="xs" fontWeight="bold">
            {moneyFormat(periodInfo.unitPriceInEuros, i18n.language)}
            {quantitySuffix}
          </Text>
        </HStack>
      )
    }
    return null
  }, [
    state,
    availabilityInfo,
    periodInfo,
    isInSelection,
    requestedQuantity,
    isDelayDisabled,
    disabledExplanation,
    t,
    i18n.language,
  ])

  const cellContent = (
    <Box
      position="relative"
      w="100%"
      pt="100%" // Square aspect ratio
      onClick={isSelectable ? onClick : undefined}
      onMouseEnter={isSelectable ? onHover : onLeave}
      onMouseLeave={isSelectable ? onLeave : undefined}
      cursor={isSelectable ? 'pointer' : 'not-allowed'}
      bg={getBgColor()}
      backgroundImage={getBackgroundImage()}
      borderRadius={getBorderRadius()}
      transition="background-color 0.15s ease, border-radius 0.1s ease"
      // Delay-window days stay focusable (aria-disabled, not removed from the
      // tab order) so keyboard users can discover why they are not bookable.
      tabIndex={isDelayDisabled ? 0 : undefined}
      // A day that cannot be picked at all (past, unavailable): an inactive component, whose
      // pale number has no contrast requirement (WCAG 1.4.3) — accessibility audits skip it.
      data-inactive={state === 'disabled' && !isDelayDisabled ? '' : undefined}
      role={isDelayDisabled ? 'button' : undefined}
      aria-disabled={isDelayDisabled ? true : undefined}
      aria-label={
        isDelayDisabled ? (disabledExplanation ?? undefined) : undefined
      }
      _focusVisible={
        isDelayDisabled
          ? {
              outline: '2px solid',
              outlineColor: 'purple.500',
              outlineOffset: '-2px',
            }
          : undefined
      }
      _dark={{
        bg:
          state === 'booked'
            ? 'red.900/20'
            : isDelayDisabled
              ? 'whiteAlpha.100'
              : undefined,
        backgroundImage:
          state === 'booked'
            ? 'repeating-linear-gradient(117deg, transparent, transparent 3px, rgba(239, 68, 68, 0.3) 3px, rgba(239, 68, 68, 0.3) 6px)'
            : isDelayDisabled
              ? 'repeating-linear-gradient(117deg, transparent, transparent 3px, rgba(255, 255, 255, 0.08) 3px, rgba(255, 255, 255, 0.08) 6px)'
              : undefined,
      }}
    >
      <Center
        position="absolute"
        inset={0}
        borderRadius={isInSelection && !isStartOrEnd ? 0 : 'full'}
      >
        {/* Start/End marker circle */}
        {isStartOrEnd && (
          <Box
            position="absolute"
            inset="15%"
            borderRadius="full"
            bg={getMarkerBg({ state, periodColor })}
            borderWidth={markerRing ? '2px' : 0}
            borderColor={markerRing}
          />
        )}

        {/* Day number */}
        <Text
          position="relative"
          zIndex={1}
          fontSize="sm"
          fontWeight={isToday || isStartOrEnd ? 'bold' : 'normal'}
          color={getTextColor({
            state,
            periodColor,
            isCurrentMonth,
            isConflict,
            isRecurringOk,
            isDelayDisabled,
          })}
          _dark={{
            color:
              state === 'booked'
                ? 'red.400'
                : isDelayDisabled
                  ? 'gray.400'
                  : undefined,
          }}
        >
          {day}
        </Text>

        {/* Progress bar: red = reserved, orange = user selection, gray = available */}
        {showProgressBar && (
          <Box
            position="absolute"
            bottom="8%"
            left="10%"
            right="10%"
            h="3px"
            display="flex"
            overflow="hidden"
            bg="gray.200"
            _dark={{ bg: 'gray.600' }}
          >
            {reservedPercent > 0 && (
              <Box
                h="100%"
                flex={`0 0 ${reservedPercent}%`}
                bg="red.500"
                _dark={{ bg: 'red.400' }}
                transition="flex 0.2s ease"
              />
            )}
            {orangePercent > 0 && (
              <Box
                h="100%"
                flex={`0 0 ${orangePercent}%`}
                bg="orange.500"
                _dark={{ bg: 'orange.400' }}
                transition="flex 0.2s ease"
              />
            )}
          </Box>
        )}

        {/* Today indicator */}
        {isToday && !isStartOrEnd && (
          <Box
            position="absolute"
            bottom="10%"
            w="4px"
            h="4px"
            borderRadius="full"
            bg="brand.500"
          />
        )}

        {/* Conflict warning chip — inside Center so absolute % is relative to the visible square */}
        {isConflict && !isInSelection && state !== 'disabled' && (
          <Box
            position="absolute"
            top="6%"
            right="6%"
            zIndex={3}
            color="orange.500"
            lineHeight={0}
            _dark={{ color: 'orange.900' }}
          >
            <LuDot size={12} />
          </Box>
        )}
      </Center>
    </Box>
  )

  if (tooltipContent) {
    const showTooltip =
      (periodInfo && isInSelection) ||
      state === 'booked' ||
      state === 'partially_booked' ||
      isDelayDisabled

    if (showTooltip) {
      return (
        <Tooltip content={tooltipContent} positioning={{ placement: 'top' }}>
          {cellContent}
        </Tooltip>
      )
    }
  }

  return cellContent
}

export default DayCell
