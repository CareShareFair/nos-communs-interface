import type { TFunction } from 'i18next'

import {
  bookingOptionBreakdownLinesFromSnapshots,
  snapshotsFromBookingOptionsConnection,
} from '@/domain/booking/bookingOptionSnapshots'
import type {
  BookingOptionBreakdownLine,
  BookingPeriod,
} from '@/domain/booking/types'

type RawPeriod = {
  id?: string | null
  startDate?: string | null
  endDate?: string | null
  price?: number | null
  priceInEuros?: number | null
  periodType?: string | null
  quantity?: number | null
  unitPriceInCents?: number | null
  unitPriceInEuros?: number | null
  totalPriceInEuros?: number | null
  effectiveInstanceCount?: number | null
  status?: string | null
}

type BookingOptionsInput = Parameters<
  typeof snapshotsFromBookingOptionsConnection
>[0]

export type BookingPriceBreakdownInput = {
  allPeriods: ReadonlyArray<RawPeriod> | null | undefined
  bookingOptions: BookingOptionsInput
  t: TFunction
  language: string
}

export type BookingPriceBreakdown = {
  activePeriods: BookingPeriod[]
  optionLines: BookingOptionBreakdownLine[]
  allPeriodCount: number
  activePeriodCount: number
}

export function computeBookingPriceBreakdown(
  input: BookingPriceBreakdownInput
): BookingPriceBreakdown {
  const allPeriods = input.allPeriods ?? []
  const allPeriodCount = allPeriods.length

  const activePeriods: BookingPeriod[] = allPeriods
    .filter((p) => p.status !== 'canceled')
    .map((period) => ({
      id: period.id ?? '',
      startDate: period.startDate ?? '',
      endDate: period.endDate ?? '',
      price: period.price ?? 0,
      priceInEuros: period.priceInEuros ?? 0,
      periodType: period.periodType ?? 'day',
      quantity: period.quantity ?? 1,
      unitPriceInCents: period.unitPriceInCents ?? 0,
      unitPriceInEuros: period.unitPriceInEuros ?? 0,
      totalPriceInEuros: period.totalPriceInEuros ?? 0,
      effectiveInstanceCount: period.effectiveInstanceCount ?? 1,
    }))

  const activePeriodCount = activePeriods.length

  // After the backend fix, lineTotalCents for each option already reflects the active
  // occurrence count (MaterialBookingAggregatePriceRefresher updates it on cancel/restore).
  // Use activePeriodCount as mainPeriodCount so the per-occurrence label is correct.
  const snapshots = snapshotsFromBookingOptionsConnection(input.bookingOptions)
  const optionLines = bookingOptionBreakdownLinesFromSnapshots(
    snapshots,
    input.t,
    input.language,
    activePeriodCount > 1 ? activePeriodCount : undefined
  )

  return { activePeriods, optionLines, allPeriodCount, activePeriodCount }
}
