/**
 * PriceGrid Component
 *
 * Displays the tariff grid showing available period types and their prices.
 * Used in the booking sidebar to help users understand the pricing structure.
 */

import { Box, HStack, Text, VStack } from '@chakra-ui/react'
import { moneyFormat } from '@utils/money'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useColorModeValue } from '@/components/ui/color-mode'
import {
  AvailablePeriod,
  getPeriodColor,
  getPeriodTypeLabelKey,
  PERIOD_TYPE_ORDER,
} from '@/domain/booking/types'

// ============================================
// TYPES
// ============================================

interface PriceGridProps {
  /** Available periods with their prices */
  availablePeriods: AvailablePeriod[]
  /** Show only enabled periods */
  showOnlyEnabled?: boolean
  /** Compact mode for smaller spaces */
  compact?: boolean
  /** Active period types to highlight (e.g. from current estimate) */
  activePeriodTypes?: string[]
}

// ============================================
// PERIOD ITEM
// ============================================

interface PeriodItemProps {
  period: AvailablePeriod
  compact?: boolean
  isActive?: boolean
}

const PeriodItem = ({ period, compact, isActive }: PeriodItemProps) => {
  const { t, i18n } = useTranslation()
  const color = getPeriodColor(period.periodType)
  const label = t(getPeriodTypeLabelKey(period.periodType))
  const bgActive = useColorModeValue('gray.100', 'whiteAlpha.50')
  const bgDefault = useColorModeValue('white', 'gray.900')

  // Calculate price - handle both priceInEuros and priceInCents
  const priceInEuros =
    period.priceInEuros !== null && period.priceInEuros !== undefined
      ? period.priceInEuros
      : period.priceInCents !== null && period.priceInCents !== undefined
        ? period.priceInCents / 100
        : null

  const isFree = priceInEuros === 0
  const hasPrice = priceInEuros !== null

  // Format price display
  const getPriceDisplay = () => {
    if (!hasPrice) return '-'
    if (isFree) return t('pooling.booking.priceGrid.free')
    return moneyFormat(priceInEuros, i18n.language)
  }

  return (
    <HStack
      justify="space-between"
      py={compact ? 1 : 2.5}
      px={compact ? 2 : 3.5}
      bg={isActive ? bgActive : bgDefault}
      borderRadius="xl"
      borderLeft="4px solid"
      borderLeftColor={color.bg}
      position="relative"
      transition="all 0.2s"
      {...(isActive && {
        outline: '1.5px solid',
        outlineColor: color.bg,
        outlineOffset: '-1.5px',
      })}
    >
      <HStack gap={2}>
        <Box w={2.5} h={2.5} borderRadius="full" bg={color.bg} />
        <Text
          fontSize={compact ? 'xs' : 'sm'}
          fontWeight={isActive ? 'bold' : 'medium'}
        >
          {label}
        </Text>
      </HStack>

      <HStack gap={2}>
        {isActive && (
          <Box
            bg={color.bg}
            color={color.text}
            fontSize="9px"
            fontWeight="800"
            px={2}
            py={0.5}
            borderRadius="full"
            textTransform="uppercase"
          >
            {t('pooling.booking.priceGrid.applied')}
          </Box>
        )}
        <Text
          fontSize={compact ? 'xs' : 'sm'}
          fontWeight="bold"
          color={isFree ? 'green.500' : hasPrice ? 'inherit' : 'gray.400'}
        >
          {getPriceDisplay()}
        </Text>
      </HStack>
    </HStack>
  )
}

// ============================================
// MAIN COMPONENT
// ============================================

export const PriceGrid = ({
  availablePeriods,
  showOnlyEnabled = true,
  compact = false,
  activePeriodTypes = [],
}: PriceGridProps) => {
  const { t } = useTranslation()

  const normalizedActiveTypes = useMemo(
    () => activePeriodTypes.map((t) => t.toLowerCase()),
    [activePeriodTypes]
  )

  // Filter and sort periods
  const sortedPeriods = useMemo(
    () =>
      [...availablePeriods]
        .filter((p) => !showOnlyEnabled || p.enabled)
        .sort((a, b) => {
          const aIndex = PERIOD_TYPE_ORDER.indexOf(a.periodType.toLowerCase())
          const bIndex = PERIOD_TYPE_ORDER.indexOf(b.periodType.toLowerCase())
          return aIndex - bIndex
        }),
    [availablePeriods, showOnlyEnabled]
  )

  return (
    <Box
      p={compact ? 2 : 4}
      bg="gray.50"
      _dark={{ bg: 'gray.900' }}
      borderRadius="lg"
    >
      <Text
        fontSize={compact ? 'xs' : 'sm'}
        fontWeight="semibold"
        mb={compact ? 2 : 3}
        color="gray.600"
        _dark={{ color: 'gray.400' }}
      >
        {t('pooling.booking.priceGrid.title')}
      </Text>
      {sortedPeriods.length > 0 ? (
        <VStack gap={compact ? 1 : 2} align="stretch">
          {sortedPeriods.map((period) => (
            <PeriodItem
              key={period.periodType}
              period={period}
              compact={compact}
              isActive={normalizedActiveTypes.includes(
                period.periodType.toLowerCase()
              )}
            />
          ))}
        </VStack>
      ) : (
        <Text
          fontSize={compact ? 'xs' : 'sm'}
          color="gray.500"
          fontStyle="italic"
        >
          {t('pooling.booking.priceGrid.noPeriods')}
        </Text>
      )}
    </Box>
  )
}

export default PriceGrid
