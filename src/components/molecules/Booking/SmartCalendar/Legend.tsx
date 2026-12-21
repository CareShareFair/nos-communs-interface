/**
 * Legend Component
 *
 * Displays a color legend for the different period types
 * used in the booking breakdown.
 */

import { Box, HStack, Text, Wrap, WrapItem } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import {
  getPeriodColor,
  getPeriodTypeLabelKey,
  PERIOD_TYPE_ORDER,
} from '@/domain/booking/types'

import { getPeriodMarkerColor } from './dayCellColors'

// ============================================
// TYPES
// ============================================

interface LegendProps {
  /** Period types to display (in order of appearance) */
  periodTypes: string[]
  /** Compact mode */
  compact?: boolean
  /** Show unavailable indicator */
  showUnavailable?: boolean
  /** Show partially available indicator */
  showPartiallyAvailable?: boolean
  /** Show the advance-booking delay window indicator (grayed-out days) */
  showDelayWindow?: boolean
}

// ============================================
// LEGEND ITEM
// ============================================

interface LegendItemProps {
  periodType: string
  compact?: boolean
}

const LegendItem = ({ periodType, compact }: LegendItemProps) => {
  const { t } = useTranslation()
  const color = getPeriodColor(periodType)
  const label = t(getPeriodTypeLabelKey(periodType))

  return (
    <HStack gap={1}>
      <Box
        w={compact ? 2 : 3}
        h={compact ? 2 : 3}
        borderRadius="full"
        bg={getPeriodMarkerColor(color)}
      />
      <Text
        fontSize={compact ? 'xs' : 'sm'}
        color="gray.600"
        _dark={{ color: 'gray.400' }}
      >
        {label}
      </Text>
    </HStack>
  )
}

// ============================================
// UNAVAILABLE LEGEND ITEM
// ============================================

interface UnavailableLegendItemProps {
  compact?: boolean
}

const UnavailableLegendItem = ({ compact }: UnavailableLegendItemProps) => {
  const { t } = useTranslation()
  const size = compact ? 2 : 3

  return (
    <HStack gap={1}>
      <Box
        w={size * 4}
        h={size}
        borderRadius="sm"
        bg="red.50"
        backgroundImage="repeating-linear-gradient(117deg, transparent, transparent 2px, rgba(239, 68, 68, 0.35) 2px, rgba(239, 68, 68, 0.35) 4px)"
        border="1px solid"
        borderColor="red.200"
        _dark={{
          bg: 'red.900/20',
          borderColor: 'red.700',
          backgroundImage:
            'repeating-linear-gradient(117deg, transparent, transparent 2px, rgba(239, 68, 68, 0.4) 2px, rgba(239, 68, 68, 0.4) 4px)',
        }}
      />
      <Text
        fontSize={compact ? 'xs' : 'sm'}
        color="gray.600"
        _dark={{ color: 'gray.400' }}
      >
        {t('pooling.booking.legend.unavailable')}
      </Text>
    </HStack>
  )
}

const DelayWindowLegendItem = ({ compact }: { compact?: boolean }) => {
  const { t } = useTranslation()
  const size = compact ? 2 : 3

  return (
    <HStack gap={1}>
      <Box
        w={size * 4}
        h={size}
        borderRadius="sm"
        bg="gray.100"
        backgroundImage="repeating-linear-gradient(117deg, transparent, transparent 2px, rgba(113, 128, 150, 0.3) 2px, rgba(113, 128, 150, 0.3) 4px)"
        border="1px solid"
        borderColor="gray.300"
        _dark={{
          bg: 'whiteAlpha.100',
          borderColor: 'gray.600',
          backgroundImage:
            'repeating-linear-gradient(117deg, transparent, transparent 2px, rgba(255, 255, 255, 0.15) 2px, rgba(255, 255, 255, 0.15) 4px)',
        }}
      />
      <Text
        fontSize={compact ? 'xs' : 'sm'}
        color="gray.600"
        _dark={{ color: 'gray.400' }}
      >
        {t('pooling.booking.legend.delayWindow')}
      </Text>
    </HStack>
  )
}

const PartiallyAvailableLegendItem = ({ compact }: { compact?: boolean }) => {
  const { t } = useTranslation()
  const size = compact ? 2 : 3

  return (
    <HStack gap={1}>
      <Box
        w={size * 4}
        h={size}
        borderRadius="sm"
        display="flex"
        overflow="hidden"
        bg="gray.200"
        _dark={{ bg: 'gray.600' }}
      >
        <Box flex="0 0 33%" bg="red.500" _dark={{ bg: 'red.400' }} />
        <Box flex="0 0 33%" bg="orange.500" _dark={{ bg: 'orange.400' }} />
      </Box>
      <Text
        fontSize={compact ? 'xs' : 'sm'}
        color="gray.600"
        _dark={{ color: 'gray.400' }}
      >
        {t('pooling.booking.legend.partiallyAvailable')}
      </Text>
    </HStack>
  )
}

// ============================================
// MAIN COMPONENT
// ============================================

export const Legend = ({
  periodTypes,
  compact = false,
  showUnavailable = false,
  showPartiallyAvailable = false,
  showDelayWindow = false,
}: LegendProps) => {
  const { t } = useTranslation()

  // Sort period types by defined order
  const sortedTypes = [...new Set(periodTypes)].sort((a, b) => {
    const aIndex = PERIOD_TYPE_ORDER.indexOf(a.toLowerCase())
    const bIndex = PERIOD_TYPE_ORDER.indexOf(b.toLowerCase())
    return aIndex - bIndex
  })

  // Don't render if nothing to show
  if (
    sortedTypes.length === 0 &&
    !showUnavailable &&
    !showPartiallyAvailable &&
    !showDelayWindow
  ) {
    return null
  }

  return (
    <Box
      p={compact ? 2 : 3}
      bg="gray.50"
      _dark={{ bg: 'gray.900' }}
      borderRadius="md"
    >
      <Text
        fontSize="xs"
        fontWeight="medium"
        color="gray.500"
        mb={compact ? 1 : 2}
      >
        {t('pooling.booking.legend.title')}
      </Text>
      <Wrap gap={compact ? 2 : 3}>
        {sortedTypes.map((type) => (
          <WrapItem key={type}>
            <LegendItem periodType={type} compact={compact} />
          </WrapItem>
        ))}
        {showPartiallyAvailable && (
          <WrapItem>
            <PartiallyAvailableLegendItem compact={compact} />
          </WrapItem>
        )}
        {showUnavailable && (
          <WrapItem>
            <UnavailableLegendItem compact={compact} />
          </WrapItem>
        )}
        {showDelayWindow && (
          <WrapItem>
            <DelayWindowLegendItem compact={compact} />
          </WrapItem>
        )}
      </Wrap>
    </Box>
  )
}

export default Legend
