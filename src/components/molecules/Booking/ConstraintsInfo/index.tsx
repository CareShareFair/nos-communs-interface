/**
 * ConstraintsInfo Component
 *
 * Displays booking constraints such as minimum and maximum durations,
 * and operating hours for the material.
 */

import { Box, HStack, Icon, Text, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuCalendar, LuClock, LuInfo } from 'react-icons/lu'

import {
  BookingConstraints,
  getDurationUnitLabelKey,
} from '@/domain/booking/types'

// ============================================
// TYPES
// ============================================

interface ConstraintsInfoProps {
  /** Booking constraints from API */
  constraints: BookingConstraints | null
  /** Show operating hours (for hourly bookings) */
  showOperatingHours?: boolean
  /** Compact display */
  compact?: boolean
}

// ============================================
// CONSTRAINT ITEM
// ============================================

interface ConstraintItemProps {
  icon: typeof LuClock
  label: string
  value: string
  compact?: boolean
}

const ConstraintItem = ({
  icon: IconComponent,
  label,
  value,
  compact,
}: ConstraintItemProps) => (
  <HStack gap={2} fontSize={compact ? 'xs' : 'sm'}>
    <Icon color="gray.500">
      <IconComponent />
    </Icon>
    <Text color="gray.600" _dark={{ color: 'gray.400' }}>
      {label}:
    </Text>
    <Text fontWeight="medium">{value}</Text>
  </HStack>
)

// ============================================
// MAIN COMPONENT
// ============================================

export const ConstraintsInfo = ({
  constraints,
  showOperatingHours = true,
  compact = false,
}: ConstraintsInfoProps) => {
  const { t } = useTranslation()

  if (!constraints) {
    return null
  }

  const hasMinDuration =
    constraints.minDuration !== null && constraints.minDuration > 0
  const hasMaxDuration =
    constraints.maxDuration !== null && constraints.maxDuration > 0
  const hasOperatingHours =
    showOperatingHours && constraints.operatingHours !== null

  if (!hasMinDuration && !hasMaxDuration && !hasOperatingHours) {
    return null
  }

  const formatDuration = (duration: number, unit: string | null) => {
    if (!unit) return `${duration}`
    const unitLabel = t(getDurationUnitLabelKey(unit), { count: duration })
    return `${duration} ${unitLabel}`
  }

  return (
    <Box
      p={compact ? 2 : 3}
      bg="brand.50"
      _dark={{ bg: 'blue.900/20' }}
      borderRadius="md"
      borderLeft="4px solid"
      borderLeftColor="brand.400"
    >
      <HStack gap={2} mb={compact ? 1 : 2}>
        <Icon color="brand.fg">
          <LuInfo />
        </Icon>
        <Text
          fontSize={compact ? 'xs' : 'sm'}
          fontWeight="semibold"
          color="brand.700"
          _dark={{ color: 'blue.300' }}
        >
          {t('pooling.booking.constraints.title')}
        </Text>
      </HStack>

      <VStack gap={compact ? 1 : 2} align="stretch" pl={6}>
        {hasMinDuration && (
          <ConstraintItem
            icon={LuCalendar}
            label={t('pooling.booking.constraints.minDuration')}
            value={formatDuration(
              constraints.minDuration!,
              constraints.minDurationUnit
            )}
            compact={compact}
          />
        )}

        {hasMaxDuration && (
          <ConstraintItem
            icon={LuCalendar}
            label={t('pooling.booking.constraints.maxDuration')}
            value={formatDuration(
              constraints.maxDuration!,
              constraints.maxDurationUnit
            )}
            compact={compact}
          />
        )}

        {hasOperatingHours && constraints.operatingHours && (
          <ConstraintItem
            icon={LuClock}
            label={t('pooling.booking.constraints.operatingHours')}
            value={`${constraints.operatingHours.start} - ${constraints.operatingHours.end}`}
            compact={compact}
          />
        )}
      </VStack>
    </Box>
  )
}

export default ConstraintsInfo
