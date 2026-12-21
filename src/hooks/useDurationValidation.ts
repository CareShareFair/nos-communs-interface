import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { DurationUnit } from '@/components/molecules/Form/Pooling/Material/types'
import {
  DurationValidationConfig,
  DurationValidationResult,
  formatDuration,
  hoursToDuration,
  validateDurationWithUnits,
} from '@/utils/periodConfig'

export interface UseDurationValidationOptions {
  startDate: Date | null
  endDate: Date | null
  minDuration?: number | null
  minDurationUnit?: DurationUnit | null
  maxDuration?: number | null
  maxDurationUnit?: DurationUnit | null
}

export interface UseDurationValidationResult {
  isValid: boolean
  error: string | null
  errorKey: string | null
  durationInHours: number | null
  formattedDuration: string | null
  formattedMin: string | null
  formattedMax: string | null
}

/**
 * Hook to validate booking duration against min/max constraints
 */
export const useDurationValidation = ({
  startDate,
  endDate,
  minDuration,
  minDurationUnit,
  maxDuration,
  maxDurationUnit,
}: UseDurationValidationOptions): UseDurationValidationResult => {
  const { t } = useTranslation()

  return useMemo(() => {
    // No dates selected - no validation needed
    if (!startDate || !endDate) {
      return {
        isValid: true,
        error: null,
        errorKey: null,
        durationInHours: null,
        formattedDuration: null,
        formattedMin: null,
        formattedMax: null,
      }
    }

    // No constraints - always valid
    if (!minDuration && !maxDuration) {
      const durationInHours =
        (endDate.getTime() - startDate.getTime()) / 3_600_000
      return {
        isValid: true,
        error: null,
        errorKey: null,
        durationInHours,
        formattedDuration: formatDurationForDisplay(durationInHours, t),
        formattedMin: null,
        formattedMax: null,
      }
    }

    const config: DurationValidationConfig = {
      minDuration,
      minDurationUnit: minDurationUnit || 'DAY',
      maxDuration,
      maxDurationUnit: maxDurationUnit || 'DAY',
    }

    const result = validateDurationWithUnits(startDate, endDate, config)

    // Format min/max for display
    const formattedMin =
      minDuration && minDurationUnit
        ? formatDuration(minDuration, minDurationUnit, t)
        : null

    const formattedMax =
      maxDuration && maxDurationUnit
        ? formatDuration(maxDuration, maxDurationUnit, t)
        : null

    // Generate user-friendly error message
    let error: string | null = null
    let errorKey: string | null = null

    if (!result.valid && result.error) {
      errorKey = result.error

      if (result.error === 'durationTooShort' && formattedMin) {
        error = t('pooling.booking.validation.durationTooShort', {
          min: formattedMin,
        })
      } else if (result.error === 'durationTooLong' && formattedMax) {
        error = t('pooling.booking.validation.durationTooLong', {
          max: formattedMax,
        })
      } else {
        error = t('pooling.booking.validation.invalidDuration')
      }
    }

    return {
      isValid: result.valid,
      error,
      errorKey,
      durationInHours: result.durationInHours || null,
      formattedDuration: result.durationInHours
        ? formatDurationForDisplay(result.durationInHours, t)
        : null,
      formattedMin,
      formattedMax,
    }
  }, [
    startDate,
    endDate,
    minDuration,
    minDurationUnit,
    maxDuration,
    maxDurationUnit,
    t,
  ])
}

/**
 * Format duration in hours to a human-readable string
 */
const formatDurationForDisplay = (
  hours: number,
  t: (key: string, options?: any) => string
): string => {
  if (hours < 1) {
    const minutes = Math.round(hours * 60)
    return `${minutes} min`
  }

  if (hours < 24) {
    const h = Math.round(hours * 10) / 10
    return `${h} ${h === 1 ? 'heure' : 'heures'}`
  }

  const days = hours / 24
  if (days < 30) {
    const d = Math.round(days * 10) / 10
    return `${d} ${d === 1 ? 'jour' : 'jours'}`
  }

  const months = days / 30
  if (months < 12) {
    const m = Math.round(months * 10) / 10
    return `${m} mois`
  }

  const years = months / 12
  const y = Math.round(years * 10) / 10
  return `${y} ${y === 1 ? 'année' : 'années'}`
}

export default useDurationValidation
