import { useMemo } from 'react'

import type { BookingPeriod } from '@/domain/booking/types'

interface UsePartialAvailabilityParams {
  displayPeriods: BookingPeriod[]
  quantity: number | null
  instanceManagementEnabled: boolean
  locale: string
}

interface UsePartialAvailabilityResult {
  hasPartialAvailability: boolean
  affectedSlots: string[]
  minEffectiveInstanceCount: number
}

const formatSlot = (
  startStr: string,
  endStr: string,
  locale: string
): string => {
  const fmt = (s: string) => {
    const [y, m, d] = s.split('T')[0].split('-').map(Number)
    return new Date(y, m - 1, d).toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }
  const start = fmt(startStr)
  const end = fmt(endStr)
  return start === end ? start : `${start} – ${end}`
}

export const usePartialAvailability = ({
  displayPeriods,
  quantity,
  instanceManagementEnabled,
  locale,
}: UsePartialAvailabilityParams): UsePartialAvailabilityResult => {
  return useMemo(() => {
    if (!instanceManagementEnabled) {
      return {
        hasPartialAvailability: false,
        affectedSlots: [],
        minEffectiveInstanceCount: 1,
      }
    }

    const requested = quantity ?? 1
    const partial = displayPeriods.filter(
      (p) => (p.effectiveInstanceCount ?? requested) < requested
    )
    const minEffective =
      displayPeriods.length > 0
        ? Math.min(
            ...displayPeriods.map((p) => p.effectiveInstanceCount ?? requested)
          )
        : requested

    if (partial.length === 0) {
      return {
        hasPartialAvailability: false,
        affectedSlots: [],
        minEffectiveInstanceCount: requested,
      }
    }

    return {
      hasPartialAvailability: true,
      affectedSlots: partial.map((p) =>
        formatSlot(p.startDate, p.endDate, locale)
      ),
      minEffectiveInstanceCount: minEffective,
    }
  }, [displayPeriods, quantity, locale, instanceManagementEnabled])
}
