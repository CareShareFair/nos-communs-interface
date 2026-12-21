/**
 * PeriodBreakdown Component
 *
 * Displays the detailed breakdown of a booking with each period's
 * dates, type, quantity, unit price, and total.
 */

import {
  Badge,
  Box,
  HStack,
  Separator,
  Skeleton,
  Text,
  VStack,
} from '@chakra-ui/react'
import { moneyFormat } from '@utils/money'
import { useTranslation } from 'react-i18next'

import {
  BookingOptionBreakdownLine,
  BookingPeriod,
  getPeriodColor,
  getPeriodTypeLabelKey,
} from '@/domain/booking/types'

// ============================================
// TYPES
// ============================================

interface PeriodBreakdownProps {
  /** List of booking periods */
  periods: BookingPeriod[]
  /** Total price in euros */
  totalPriceInEuros: number
  /** Loading state */
  loading?: boolean
  /** Show detailed calculation */
  showDetails?: boolean
  /** Hide title and total (when used with PriceSummary) */
  hideHeader?: boolean
  /** Number of instances booked (shown when > 1) */
  bookingQuantity?: number
  /** When false, never show per-instance / stock multiplier lines (single logical unit). */
  instanceManagementEnabled?: boolean
  /** Option lines (including accessories with per-period detail). */
  optionLines?: BookingOptionBreakdownLine[]
}

// ============================================
// PERIOD ROW
// ============================================

interface PeriodRowProps {
  period: BookingPeriod
  showDetails: boolean
  bookingQuantity: number
  instanceManagementEnabled: boolean
}

const periodTypeKeyMap: Record<string, string> = {
  hour: 'hour',
  half_day: 'halfDay',
  day: 'day',
  weekend: 'weekend',
  week: 'week',
  month: 'month',
  year: 'year',
}

const PeriodRow = ({
  period,
  showDetails,
  bookingQuantity,
  instanceManagementEnabled,
}: PeriodRowProps) => {
  const { t, i18n } = useTranslation()
  const color = getPeriodColor(period.periodType)
  const periodLabel = t(getPeriodTypeLabelKey(period.periodType))

  const effectiveQty = instanceManagementEnabled
    ? (period.effectiveInstanceCount ?? bookingQuantity)
    : 1

  const periodTypeKey =
    periodTypeKeyMap[period.periodType.toLowerCase()] ?? 'day'
  const quantityLabel = t(
    `pooling.booking.breakdown.periodQuantity.${periodTypeKey}`,
    { count: period.quantity }
  )
  const unitsLabel = t('pooling.booking.breakdown.unit', {
    count: effectiveQty,
  })

  const formatDate = (dateStr: string, periodType: string) => {
    const isHourly = ['hour', 'half_day'].includes(periodType.toLowerCase())
    const [datePart, timePart] = dateStr.split('T')
    const [year, month, day] = datePart.split('-').map(Number)
    const date = new Date(year, month - 1, day)

    const dateFormatted = date.toLocaleDateString(i18n.language, {
      day: 'numeric',
      month: 'short',
    })

    if (isHourly && timePart) {
      const [h, m] = timePart.split(':')
      return `${dateFormatted} ${h}:${m}`
    }

    return dateFormatted
  }

  const startDate = formatDate(period.startDate, period.periodType)
  const endDate = formatDate(period.endDate, period.periodType)
  const dateRange =
    startDate === endDate ? startDate : `${startDate} - ${endDate}`

  return (
    <Box
      py={2}
      px={3}
      bg="white"
      _dark={{ bg: 'gray.800' }}
      borderRadius="md"
      borderLeft="4px solid"
      borderLeftColor={color.bg}
    >
      <HStack justify="space-between" mb={showDetails ? 1 : 0}>
        <HStack gap={2}>
          <Badge
            size="sm"
            colorPalette={color.bg.split('.')[0]}
            variant="subtle"
          >
            {periodLabel}
          </Badge>
          <Text fontSize="xs" color="gray.500">
            {dateRange}
          </Text>
        </HStack>
        <Text fontSize="sm" fontWeight="bold">
          {moneyFormat(period.priceInEuros, i18n.language)}
        </Text>
      </HStack>

      {showDetails && (
        <Text fontSize="xs" color="gray.500">
          {effectiveQty > 1
            ? `${unitsLabel} × ${quantityLabel} × ${moneyFormat(period.unitPriceInEuros, i18n.language)}`
            : `${quantityLabel} × ${moneyFormat(period.unitPriceInEuros, i18n.language)}`}
        </Text>
      )}
    </Box>
  )
}

interface OptionRowProps {
  line: BookingOptionBreakdownLine
  showDetails: boolean
}

const OptionRow = ({ line, showDetails }: OptionRowProps) => {
  const { t, i18n } = useTranslation()
  const accessoryPeriods = line.accessoryPeriods
  const hasAccessoryDetail = (accessoryPeriods?.length ?? 0) > 0
  const bookingQty = line.accessoryBookingRequestedQuantity ?? line.quantity
  const instanceMgmt = line.accessoryInstanceManagementEnabled ?? true

  return (
    <Box
      py={2}
      px={3}
      bg="white"
      _dark={{ bg: 'gray.800' }}
      borderRadius="md"
      borderLeft="4px solid"
      borderLeftColor="brand.400"
    >
      <HStack
        justify="space-between"
        mb={showDetails && (line.detail || hasAccessoryDetail) ? 1 : 0}
      >
        <HStack gap={2} minW={0} align="flex-start">
          <Badge size="sm" colorPalette="brand" variant="subtle" flexShrink={0}>
            {t('pooling.booking.breakdown.optionBadge')}
          </Badge>
          <Text fontSize="sm" fontWeight="medium" lineClamp={2}>
            {line.title}
          </Text>
        </HStack>
        <Text fontSize="sm" fontWeight="bold" flexShrink={0}>
          {moneyFormat(line.lineTotalEuros, i18n.language)}
        </Text>
      </HStack>
      {showDetails && line.detail && !hasAccessoryDetail ? (
        <Text fontSize="xs" color="gray.500">
          {line.detail}
        </Text>
      ) : null}
      {showDetails && hasAccessoryDetail ? (
        <VStack
          gap={2}
          align="stretch"
          mt={1}
          pl={2}
          borderLeftWidth="2px"
          borderLeftColor="brand.200"
        >
          {(accessoryPeriods ?? []).map((period, index) => (
            <PeriodRow
              key={period.id || index}
              period={period}
              showDetails={showDetails}
              bookingQuantity={bookingQty}
              instanceManagementEnabled={instanceMgmt}
            />
          ))}
        </VStack>
      ) : null}
    </Box>
  )
}

// ============================================
// SKELETON
// ============================================

const BreakdownSkeleton = () => (
  <VStack gap={2} align="stretch">
    {[1, 2, 3].map((i) => (
      <Skeleton key={i} height="50px" borderRadius="md" />
    ))}
    <Separator />
    <Skeleton height="30px" borderRadius="md" />
  </VStack>
)

// ============================================
// MAIN COMPONENT
// ============================================

export const PeriodBreakdown = ({
  periods,
  totalPriceInEuros,
  loading = false,
  showDetails = true,
  hideHeader = false,
  bookingQuantity = 1,
  instanceManagementEnabled = true,
  optionLines = undefined,
}: PeriodBreakdownProps) => {
  const { t, i18n } = useTranslation()

  const hasOptionLines = (optionLines?.length ?? 0) > 0

  if (loading) {
    return (
      <Box p={4} bg="gray.50" _dark={{ bg: 'gray.900' }} borderRadius="lg">
        {!hideHeader && (
          <Text
            fontSize="sm"
            fontWeight="semibold"
            mb={3}
            color="gray.600"
            _dark={{ color: 'gray.400' }}
          >
            {t('pooling.booking.breakdown.title')}
          </Text>
        )}
        <BreakdownSkeleton />
      </Box>
    )
  }

  if (periods.length === 0 && !hasOptionLines) {
    return null
  }

  return (
    <Box p={4} bg="gray.50" _dark={{ bg: 'gray.900' }} borderRadius="lg">
      {!hideHeader && (
        <Text
          fontSize="sm"
          fontWeight="semibold"
          mb={3}
          color="gray.600"
          _dark={{ color: 'gray.400' }}
        >
          {t('pooling.booking.breakdown.title')}
        </Text>
      )}

      <VStack gap={0} align="stretch">
        {periods.length > 0 && (
          <Box maxH="240px" overflowY="auto" mb={2}>
            <VStack gap={2} align="stretch">
              {periods.map((period, index) => (
                <PeriodRow
                  key={period.id || index}
                  period={period}
                  showDetails={showDetails}
                  bookingQuantity={bookingQuantity}
                  instanceManagementEnabled={instanceManagementEnabled}
                />
              ))}
            </VStack>
          </Box>
        )}

        {hasOptionLines ? (
          <Box maxH="200px" overflowY="auto">
            <VStack gap={2} align="stretch">
              {periods.length > 0 ? <Separator my={1} /> : null}
              <Text
                fontSize="xs"
                fontWeight="semibold"
                color="gray.600"
                _dark={{ color: 'gray.400' }}
                px={3}
              >
                {t('pooling.booking.addons.title')}
              </Text>
              {(optionLines ?? []).map((line) => (
                <OptionRow
                  key={line.id}
                  line={line}
                  showDetails={showDetails}
                />
              ))}
            </VStack>
          </Box>
        ) : null}

        {!hideHeader && (
          <>
            <Separator my={2} />

            <HStack justify="space-between" px={3}>
              <Text fontSize="sm" fontWeight="semibold">
                {t('pooling.booking.breakdown.total')}
              </Text>
              <Text fontSize="lg" fontWeight="bold" color="green.600">
                {moneyFormat(totalPriceInEuros, i18n.language)}
              </Text>
            </HStack>
          </>
        )}
      </VStack>
    </Box>
  )
}

export default PeriodBreakdown
