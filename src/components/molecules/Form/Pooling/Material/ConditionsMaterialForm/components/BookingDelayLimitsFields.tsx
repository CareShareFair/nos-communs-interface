import { Box, HStack, Text, VStack } from '@chakra-ui/react'
import React, { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'
import { NumberInputField, NumberInputRoot } from '@/components/ui/number-input'

export interface BookingDelayLimitsFieldsProps {
  /** Minimum advance delay in days (null = no constraint) */
  minDelay: number | null
  /** Maximum advance delay in days (null = no constraint) */
  maxDelay: number | null
  onMinDelayChange: (value: number | null) => void
  onMaxDelayChange: (value: number | null) => void
}

type DelayUnit = 'days' | 'weeks' | 'months' | 'years'

const UNIT_FACTORS: Record<DelayUnit, number> = {
  days: 1,
  weeks: 7,
  months: 30,
  years: 365,
}

/** Most readable unit for a stored day count (largest factor that divides it) */
const inferUnit = (days: number | null): DelayUnit => {
  if (days === null || days === 0) return 'days'
  if (days % 365 === 0) return 'years'
  if (days % 30 === 0) return 'months'
  if (days % 7 === 0) return 'weeks'
  return 'days'
}

interface DelayFieldProps {
  label: string
  /** Value in days */
  value: number | null
  /** Emits a value in days */
  onChange: (value: number | null) => void
}

const DelayField = ({ label, value, onChange }: DelayFieldProps) => {
  const { t } = useTranslation()
  const [unit, setUnit] = useState<DelayUnit>(() => inferUnit(value))
  const lastEmittedRef = useRef<number | null>(value)

  // Re-infer the unit when the value changes externally (store initialization)
  useEffect(() => {
    if (value !== lastEmittedRef.current) {
      lastEmittedRef.current = value
      setUnit(inferUnit(value))
    }
  }, [value])

  const factor = UNIT_FACTORS[unit]
  const displayValue =
    value !== null && value % factor === 0 ? value / factor : value

  const emit = (days: number | null) => {
    lastEmittedRef.current = days
    onChange(days)
  }

  const unitItems = (['days', 'weeks', 'months', 'years'] as DelayUnit[]).map(
    (u) => ({
      value: u,
      label: t(`pooling.form.conditions.groups.limits.delayUnit.${u}`),
    })
  )

  return (
    <Box flex={1}>
      <Text fontSize="xs" color="fg.muted" mb={1}>
        {label}
      </Text>
      <HStack gap={2}>
        <NumberInputRoot
          flex={1}
          min={0}
          value={displayValue !== null ? String(displayValue) : ''}
          onValueChange={(v) => emit(v.value ? Number(v.value) * factor : null)}
        >
          <NumberInputField placeholder="–" />
        </NumberInputRoot>
        <NativeSelectRoot flex={1}>
          <NativeSelectField
            items={unitItems}
            value={unit}
            onChange={(e) => {
              const newUnit = e.currentTarget.value as DelayUnit
              setUnit(newUnit)
              if (displayValue !== null) {
                emit(displayValue * UNIT_FACTORS[newUnit])
              }
            }}
          />
        </NativeSelectRoot>
      </HStack>
    </Box>
  )
}

export const BookingDelayLimitsFields = ({
  minDelay,
  maxDelay,
  onMinDelayChange,
  onMaxDelayChange,
}: BookingDelayLimitsFieldsProps) => {
  const { t } = useTranslation()

  // "3 jours" / "2 ans" — value expressed in its most readable unit
  const formatDelay = (days: number): string => {
    const unit = inferUnit(days)
    const count = days / UNIT_FACTORS[unit]
    return t(`pooling.form.conditions.groups.limits.delayValue.${unit}`, {
      count,
    })
  }

  let summary: string | null = null
  if (minDelay !== null && maxDelay !== null) {
    summary = t('pooling.form.conditions.groups.limits.delaySummary.minMax', {
      min: formatDelay(minDelay),
      max: formatDelay(maxDelay),
    })
  } else if (minDelay !== null) {
    summary = t('pooling.form.conditions.groups.limits.delaySummary.minOnly', {
      min: formatDelay(minDelay),
    })
  } else if (maxDelay !== null) {
    summary = t('pooling.form.conditions.groups.limits.delaySummary.maxOnly', {
      max: formatDelay(maxDelay),
    })
  }

  return (
    <VStack gap={4} align="stretch">
      <Box>
        <HStack gap={3} align="flex-start">
          <DelayField
            label={t('pooling.form.conditions.groups.limits.delayMin')}
            value={minDelay}
            onChange={onMinDelayChange}
          />
          <DelayField
            label={t('pooling.form.conditions.groups.limits.delayMax')}
            value={maxDelay}
            onChange={onMaxDelayChange}
          />
        </HStack>
        {summary ? (
          <Text
            fontSize="xs"
            color="brand.fg"
            _dark={{ color: 'blue.300' }}
            fontStyle="italic"
            mt={2}
          >
            {summary}
          </Text>
        ) : (
          <Text fontSize="xs" color="fg.muted" mt={2}>
            {t('pooling.form.conditions.groups.limits.delayHint')}
          </Text>
        )}
      </Box>
    </VStack>
  )
}
