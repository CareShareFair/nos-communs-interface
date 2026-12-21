import { useMutation } from '@apollo/client/react'
import { useEffect, useRef, useState } from 'react'

import { CheckRecurringAvailabilityDocument } from '@/graphql/api/generated'
import {
  computeNthWeekday,
  getWeekdaysCoveredByPeriod,
  type RecurrenceConfig,
} from '@/utils/recurrence'

export interface RecurrenceSlot {
  startDate: string
  endDate: string
  available: boolean
  effectiveQuantity: number
  priceInCents: number | null
  periodQuantity: number
  /** Period type from the backend pricing optimizer (e.g. 'weekend', 'day') */
  periodType: string | null
  /** Unit price in cents for this slot */
  unitPriceInCents: number | null
  /** Unit price in euros for this slot */
  unitPriceInEuros: number | null
}

export interface RecurringBookingOptionLine {
  materialOptionId: string
  lineTotalCents: number
  quantity: number
}

export interface RecurrenceSlotsResult {
  slots: RecurrenceSlot[]
  totalBookingPriceInCents: number | null
  bookingOptionLines: RecurringBookingOptionLine[]
  materialBooking: any | null
  isLoading: boolean
}

interface Options {
  materialId: string
  startDate: string | null
  endDate: string | null
  quantity: number
  config: RecurrenceConfig
  selectedOptionsJson?: string
  /** Variant lines (COM-247), one per complete combination. */
  variantLines?: { valueIds: string[]; quantity: number }[]
  startTime?: string | null
  endTime?: string | null
  /** When set, the API uses this booking's borrower and circle for tariff resolution. */
  bookingId?: string | null
}

function buildVars({
  materialId,
  startDate,
  endDate,
  quantity,
  config,
  selectedOptionsJson,
  variantLines,
  startTime,
  endTime,
  bookingId,
}: Options) {
  if (!startDate || !endDate) return null

  let nthWeekdayPosition: number | undefined
  let nthWeekdayDay: number | undefined

  if (config.intervalUnit === 'month' && config.monthlyMode === 'nth_weekday') {
    const nth = computeNthWeekday(startDate)
    nthWeekdayPosition = nth.position
    nthWeekdayDay = nth.isoDow
  }

  let startIso = startDate.split('T')[0]
  let endIso = endDate.split('T')[0]

  if (startTime && endTime) {
    const pad = (s: string) => s.padStart(2, '0')
    const [sh, sm] = startTime.split(':')
    const [eh, em] = endTime.split(':')
    startIso = `${startIso}T${pad(sh)}:${pad(sm)}:00`
    endIso = `${endIso}T${pad(eh)}:${pad(em)}:00`
  }

  return {
    materialId,
    startDate: startIso,
    endDate: endIso,
    quantity,
    recurrenceIntervalUnit: config.intervalUnit,
    recurrenceIntervalValue: config.intervalValue,
    recurrenceMonthlyMode:
      config.intervalUnit === 'month' ? config.monthlyMode : undefined,
    recurrenceNthWeekdayPosition: nthWeekdayPosition,
    recurrenceNthWeekdayDay: nthWeekdayDay,
    until: config.endMode === 'until' ? (config.until ?? undefined) : undefined,
    occurrenceCount:
      config.endMode === 'count' ? config.occurrenceCount : undefined,
    recurrenceWeekdays:
      config.intervalUnit === 'week'
        ? config.weekdays.length > 0
          ? config.weekdays
          : getWeekdaysCoveredByPeriod(startDate, endDate)
        : undefined,
    selectedOptionsJson: selectedOptionsJson ?? undefined,
    variantLines: variantLines ?? undefined,
    bookingId: bookingId ?? undefined,
  }
}

export function useRecurrenceSlots({
  materialId,
  startDate,
  endDate,
  quantity,
  config,
  selectedOptionsJson,
  variantLines,
  startTime,
  endTime,
  bookingId,
}: Options): RecurrenceSlotsResult {
  const [slots, setSlots] = useState<RecurrenceSlot[]>([])
  const [totalBookingPriceInCents, setTotalBookingPriceInCents] = useState<
    number | null
  >(null)
  const [bookingOptionLines, setBookingOptionLines] = useState<
    RecurringBookingOptionLine[]
  >([])
  const [materialBooking, setMaterialBooking] = useState<any | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [checkAvailability] = useMutation(CheckRecurringAvailabilityDocument)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const varsKey = JSON.stringify(
    buildVars({
      materialId,
      startDate,
      endDate,
      quantity,
      config,
      selectedOptionsJson,
      variantLines,
      startTime,
      endTime,
      bookingId,
    })
  )

  useEffect(() => {
    const vars = buildVars({
      materialId,
      startDate,
      endDate,
      quantity,
      config,
      selectedOptionsJson,
      variantLines,
      startTime,
      endTime,
      bookingId,
    })
    if (!vars) {
      setSlots([])
      setTotalBookingPriceInCents(null)
      setBookingOptionLines([])
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      checkAvailability({ variables: vars })
        .then((result) => {
          const booking =
            result.data?.checkRecurringAvailabilityMaterialBooking
              ?.materialBooking
          setMaterialBooking(booking)
          const rawPeriods = booking?.periods
          if (Array.isArray(rawPeriods)) {
            setSlots(
              rawPeriods.map((p: any) => ({
                startDate: p.startDate,
                endDate: p.endDate,
                available: p.effectiveInstanceCount > 0,
                effectiveQuantity: p.effectiveInstanceCount,
                priceInCents:
                  p.unitPriceInCents != null && p.quantity != null
                    ? p.unitPriceInCents * p.quantity * p.effectiveInstanceCount
                    : null,
                periodQuantity: p.quantity ?? 1,
                periodType: p.periodType?.toLowerCase() ?? null,
                unitPriceInCents: p.unitPriceInCents ?? null,
                unitPriceInEuros: p.unitPriceInEuros ?? null,
              }))
            )
          }
          setIsLoading(false)
          setTotalBookingPriceInCents(booking?.price ?? null)
          const optionEdges = booking?.bookingOptions?.edges ?? []
          setBookingOptionLines(
            optionEdges.flatMap((e: any) => {
              const node = e?.node
              const moId = node?.materialOption?.id
              if (!node || !moId || (node.quantity ?? 0) < 1) return []
              const cents = node.lineTotalCents
              if (typeof cents !== 'number' || cents <= 0) return []
              return [
                {
                  materialOptionId: moId,
                  lineTotalCents: cents,
                  quantity: node.quantity ?? 1,
                },
              ]
            })
          )
        })
        .catch(() => {
          setIsLoading(false)
          setSlots([])
          setTotalBookingPriceInCents(null)
          setBookingOptionLines([])
          setMaterialBooking(null)
        })
    }, 600)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [varsKey])

  return {
    slots,
    totalBookingPriceInCents,
    bookingOptionLines,
    materialBooking,
    isLoading,
  }
}
