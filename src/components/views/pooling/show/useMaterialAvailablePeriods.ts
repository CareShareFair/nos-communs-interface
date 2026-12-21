import { useMemo } from 'react'

import type { AvailablePeriod } from '@/domain/booking/types'

/** `userPricingPeriods` of a material (a JSON string or an array) as the price grid's rows. */
export const useMaterialAvailablePeriods = (
  userPricingPeriods: unknown
): AvailablePeriod[] =>
  useMemo((): AvailablePeriod[] => {
    if (!userPricingPeriods) return []
    let periods: Array<{
      periodType?: string
      priceInCents?: number | null
      priceInEuros?: number | null
      enabled?: boolean
    }> = []

    if (typeof userPricingPeriods === 'string') {
      try {
        periods = JSON.parse(userPricingPeriods)
      } catch {
        periods = []
      }
    } else if (Array.isArray(userPricingPeriods)) {
      periods = userPricingPeriods
    }

    return periods.map((p) => ({
      periodType: p?.periodType?.toLowerCase() || 'day',
      priceInCents: p?.priceInCents ?? null,
      priceInEuros: p?.priceInEuros ?? null,
      enabled: p?.enabled || false,
    }))
  }, [userPricingPeriods])
