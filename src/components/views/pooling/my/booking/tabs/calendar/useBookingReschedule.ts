import { useMutation } from '@apollo/client/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import type { DayShortcut } from '@/components/molecules/Booking/BookingFlow/types'
import { RecurrenceConfig } from '@/components/molecules/Form/Pooling/Material/Booking/AvailabilityPlanning/RecurrenceFields'
import { useRecurrenceSlots } from '@/components/molecules/Form/Pooling/Material/Booking/AvailabilityPlanning/useRecurrenceSlots'
import {
  AvailabilityPlanningEstimateDocument,
  MyBookingBaseDocument,
  MyBookingCalendarTabDocument,
  type MyBookingCalendarTabQuery,
  RentalPeriodType,
  RescheduleMaterialBookingDocument,
  RescheduleMaterialBookingInput,
} from '@/graphql/api/generated'

import {
  apiRuleToRescheduleState,
  buildIsoDate,
  configToRecurrenceInput,
  extractTimePart,
  pad,
  toDateString,
} from './bookingRescheduleUtils'

type Booking = NonNullable<MyBookingCalendarTabQuery['materialBooking']>

type Props = {
  booking: Booking
  bookingIri: string
  onSuccess: () => void
}

export function useBookingReschedule({
  booking,
  bookingIri,
  onSuccess,
}: Props) {
  const { t } = useTranslation()

  const [isOpen, setIsOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Detect hourly mode and pricing config from material
  const materialPricings = booking.material?.pricings?.edges ?? []
  const firstPricing = materialPricings[0]?.node
  const opStart = firstPricing?.dayAmplitudeStartHour ?? 8
  const opEnd = firstPricing?.dayAmplitudeEndHour ?? 20
  const opSplit = 13

  const allPeriods = booking.periods ?? []

  const isHourlyFromPeriods = allPeriods.some(
    (p) => p.periodType === RentalPeriodType.Hour
  )
  const isHourlyFromTimes = allPeriods.some((p) => {
    const timePart = p.startDate.includes('T')
      ? p.startDate.split('T')[1]
      : null
    return timePart !== null && !timePart.startsWith('00:00')
  })
  const isHourly = isHourlyFromPeriods || isHourlyFromTimes

  const hasHalfDayPeriod = materialPricings.some((edge) =>
    edge.node?.pricingConfigs?.edges?.some(
      (c) => c.node?.periodType === RentalPeriodType.HalfDay && c.node?.enabled
    )
  )

  const getInitialTimes = useCallback(() => {
    const firstPeriod = allPeriods[0]
    return {
      startTime: extractTimePart(firstPeriod?.startDate ?? booking.startDate),
      endTime: extractTimePart(firstPeriod?.endDate ?? booking.endDate),
    }
  }, [booking.id, allPeriods, booking.startDate, booking.endDate])

  const initialState = useMemo(() => {
    const rule = booking.recurrenceRule as Record<string, unknown> | null
    const parsed = apiRuleToRescheduleState(rule)
    const startDate = toDateString(booking.startDate)
    let endDate: string
    if (parsed.firstOccurrenceEnd) {
      endDate = parsed.firstOccurrenceEnd
    } else if (booking.periods && booking.periods.length > 0) {
      const sorted = [...booking.periods].sort((a, b) =>
        a.startDate.localeCompare(b.startDate)
      )
      endDate = toDateString(sorted[0].endDate)
    } else {
      endDate = toDateString(booking.endDate)
    }
    return {
      startDate,
      endDate,
      isRecurring: parsed.isRecurring,
      config: parsed.config,
    }
  }, [
    booking.id,
    booking.recurrenceRule,
    booking.startDate,
    booking.endDate,
    booking.periods,
  ])

  const [draftStartDate, setDraftStartDate] = useState(initialState.startDate)
  const [draftEndDate, setDraftEndDate] = useState<string | null>(
    initialState.endDate
  )
  const [draftIsRecurring, setDraftIsRecurring] = useState(
    initialState.isRecurring
  )
  const [draftConfig, setDraftConfig] = useState<RecurrenceConfig>(
    initialState.config
  )

  const [draftStartTime, setDraftStartTime] = useState<string | null>(
    getInitialTimes().startTime
  )
  const [draftEndTime, setDraftEndTime] = useState<string | null>(
    getInitialTimes().endTime
  )
  const [dayShortcut, setDayShortcut] = useState<DayShortcut>('hour')
  const [selectionMode, setSelectionMode] = useState<'single' | 'range'>(
    isHourly ? 'single' : 'range'
  )

  const handleOpen = useCallback(() => {
    const rule = booking.recurrenceRule as Record<string, unknown> | null
    const parsed = apiRuleToRescheduleState(rule)
    const startDate = toDateString(booking.startDate)
    let endDate: string
    if (parsed.firstOccurrenceEnd) {
      endDate = parsed.firstOccurrenceEnd
    } else if (booking.periods && booking.periods.length > 0) {
      const sorted = [...booking.periods].sort((a, b) =>
        a.startDate.localeCompare(b.startDate)
      )
      endDate = toDateString(sorted[0].endDate)
    } else {
      endDate = toDateString(booking.endDate)
    }
    const { startTime, endTime } = getInitialTimes()

    setDraftStartDate(startDate)
    setDraftEndDate(endDate)
    setDraftIsRecurring(parsed.isRecurring)
    setDraftConfig(parsed.config)
    setDraftStartTime(startTime)
    setDraftEndTime(endTime)
    setDayShortcut('hour')
    setSelectionMode(isHourly ? 'single' : 'range')
    setIsOpen(true)
  }, [booking, getInitialTimes, isHourly])

  const handleClose = useCallback(() => {
    setIsOpen(false)
  }, [])

  const handleSelectionModeChange = useCallback(
    (mode: 'single' | 'range') => {
      setSelectionMode(mode)
      if (mode === 'range') {
        setDraftStartTime(null)
        setDraftEndTime(null)
      } else {
        setDraftEndDate(draftStartDate)
        if (!draftStartTime) {
          const { startTime: st, endTime: et } = getInitialTimes()
          setDraftStartTime(st ?? `${pad(opStart)}:00`)
          setDraftEndTime(et ?? `${pad(opStart + 1)}:00`)
        }
        setDayShortcut('hour')
      }
    },
    [draftStartDate, draftStartTime, getInitialTimes, opStart]
  )

  const selectedOptionsJson = useMemo(() => {
    const opts = (booking.bookingOptions?.edges ?? []).flatMap((e) => {
      const node = e?.node
      if (!node || !node.quantity || node.quantity < 1) return []
      const optId = node.materialOption?.id
      if (!optId) return []
      return [{ materialOptionId: optId, quantity: node.quantity }]
    })
    return opts.length > 0 ? JSON.stringify(opts) : undefined
  }, [booking.bookingOptions])

  const materialId = booking.material?.id ?? ''
  const quantity = booking.requestedQuantity ?? 1

  const effectiveStartDate = buildIsoDate(
    draftStartDate,
    selectionMode === 'single' ? draftStartTime : null
  )
  const effectiveEndDate = draftEndDate
    ? buildIsoDate(
        draftEndDate,
        selectionMode === 'single' ? draftEndTime : null
      )
    : null

  const [estimatePreview] = useMutation(AvailabilityPlanningEstimateDocument)
  const [singlePreviewPrice, setSinglePreviewPrice] = useState<number | null>(
    null
  )
  const [isLoadingSingle, setIsLoadingSingle] = useState(false)
  const singleDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!isOpen || draftIsRecurring) {
      setSinglePreviewPrice(null)
      return
    }
    if (!draftStartDate || !draftEndDate || !materialId) return
    if (selectionMode === 'single' && (!draftStartTime || !draftEndTime)) return

    setIsLoadingSingle(true)
    if (singleDebounceRef.current) clearTimeout(singleDebounceRef.current)
    singleDebounceRef.current = setTimeout(() => {
      estimatePreview({
        variables: {
          materialId,
          startDate: effectiveStartDate,
          endDate: effectiveEndDate,
          quantity,
          selectedOptionsJson,
          bookingId: bookingIri,
        },
      })
        .then((result) => {
          const price =
            result.data?.estimateMaterialBooking?.materialBooking?.price
          setSinglePreviewPrice(typeof price === 'number' ? price / 100 : null)
          setIsLoadingSingle(false)
        })
        .catch(() => {
          setSinglePreviewPrice(null)
          setIsLoadingSingle(false)
        })
    }, 400)

    return () => {
      if (singleDebounceRef.current) clearTimeout(singleDebounceRef.current)
    }
  }, [
    isOpen,
    draftIsRecurring,
    effectiveStartDate,
    effectiveEndDate,
    materialId,
    quantity,
    selectedOptionsJson,
    bookingIri,
    estimatePreview,
  ])

  const {
    totalBookingPriceInCents,
    isLoading: isLoadingRecurring,
    slots: recurringSlots,
  } = useRecurrenceSlots({
    materialId,
    startDate: isOpen && draftIsRecurring ? draftStartDate : null,
    endDate: isOpen && draftIsRecurring ? draftEndDate : null,
    quantity,
    config: draftConfig,
    selectedOptionsJson,
    startTime: selectionMode === 'single' ? draftStartTime : null,
    endTime: selectionMode === 'single' ? draftEndTime : null,
    bookingId: bookingIri,
  })

  const cancelledDates = useMemo(() => {
    return new Set(
      (booking.periods ?? [])
        .filter((p) => p.canceledAt != null)
        .map((p) => p.startDate.split('T')[0])
    )
  }, [booking.periods])

  const recurringOkDateKeys = useMemo(() => {
    if (!draftIsRecurring || recurringSlots.length === 0) return undefined
    return new Set(
      recurringSlots
        .filter(
          (s) => s.available && !cancelledDates.has(s.startDate.split('T')[0])
        )
        .map((s) => s.startDate.split('T')[0])
    )
  }, [draftIsRecurring, recurringSlots, cancelledDates])

  const conflictDateKeys = useMemo(() => {
    if (!draftIsRecurring || recurringSlots.length === 0) return undefined
    const conflicts = new Set<string>()
    recurringSlots.forEach((s) => {
      const dateKey = s.startDate.split('T')[0]
      if (!s.available || cancelledDates.has(dateKey)) conflicts.add(dateKey)
    })
    return conflicts.size > 0 ? conflicts : undefined
  }, [draftIsRecurring, recurringSlots, cancelledDates])

  const estimatedPriceInEuros = draftIsRecurring
    ? totalBookingPriceInCents != null
      ? totalBookingPriceInCents / 100
      : null
    : singlePreviewPrice
  const isPreviewLoading = draftIsRecurring
    ? isLoadingRecurring
    : isLoadingSingle

  const bookedDays = useMemo(() => {
    const days: Date[] = []
    const addedDates = new Set<string>()
    const parseLocal = (s: string): Date => {
      const [y, m, d] = s.split('T')[0].split('-').map(Number)
      return new Date(y, m - 1, d)
    }
    const addDay = (date: Date) => {
      const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
      if (!addedDates.has(key)) {
        addedDates.add(key)
        days.push(date)
      }
    }
    booking?.material?.bookings?.edges
      ?.filter(({ node }) => node?.id !== booking.id)
      .forEach(({ node }) => {
        node?.periods?.forEach((p) => {
          const cur = parseLocal(p.startDate)
          const end = parseLocal(p.endDate)
          while (cur <= end) {
            addDay(new Date(cur))
            cur.setDate(cur.getDate() + 1)
          }
        })
      })
    return days
  }, [booking?.material?.bookings, booking?.id])

  const [reschedule] = useMutation(RescheduleMaterialBookingDocument)

  const handleSubmit = useCallback(async () => {
    if (!booking.id || !effectiveEndDate) return
    setIsSaving(true)
    try {
      const input: RescheduleMaterialBookingInput = {
        id: booking.id,
        startDate: effectiveStartDate,
        endDate: effectiveEndDate,
        ...(draftIsRecurring ? configToRecurrenceInput(draftConfig) : {}),
      }
      const result = await reschedule({
        variables: { input },
        refetchQueries: [
          {
            query: MyBookingCalendarTabDocument,
            variables: { id: booking.id },
          },
          { query: MyBookingBaseDocument, variables: { id: booking.id } },
        ],
      })
      if (result.data?.rescheduleMaterialBooking?.materialBooking) {
        toast.success(t('toasts:pooling.booking.reschedule.success'))
        setIsOpen(false)
        onSuccess()
      } else {
        toast.error(t('toasts:pooling.booking.reschedule.error'))
      }
    } catch {
      toast.error(t('toasts:pooling.booking.reschedule.error'))
    } finally {
      setIsSaving(false)
    }
  }, [
    booking.id,
    effectiveStartDate,
    effectiveEndDate,
    draftIsRecurring,
    draftConfig,
    reschedule,
    t,
    onSuccess,
  ])

  const handleShortcutChange = useCallback(
    (shortcut: DayShortcut) => {
      setDayShortcut(shortcut)
      if (shortcut === 'morning') {
        setDraftStartTime(`${pad(opStart)}:00`)
        setDraftEndTime(`${pad(opSplit)}:00`)
      } else if (shortcut === 'afternoon') {
        setDraftStartTime(`${pad(opSplit)}:00`)
        setDraftEndTime(`${pad(opEnd)}:00`)
      } else if (shortcut === 'full') {
        setDraftStartTime(`${pad(opStart)}:00`)
        setDraftEndTime(`${pad(opEnd)}:00`)
      }
    },
    [opStart, opEnd, opSplit]
  )

  const handleHourRangeChange = useCallback((startH: number, endH: number) => {
    setDayShortcut('hour')
    setDraftStartTime(`${pad(startH)}:00`)
    setDraftEndTime(`${pad(endH)}:00`)
  }, [])

  const handleTimesChange = useCallback((start: string, end: string) => {
    setDraftStartTime(start)
    setDraftEndTime(end)
  }, [])

  return {
    isOpen,
    isSaving,
    isHourly,
    hasHalfDayPeriod,
    opStart,
    opEnd,
    opSplit,
    draftStartDate,
    setDraftStartDate,
    draftEndDate,
    setDraftEndDate,
    draftIsRecurring,
    setDraftIsRecurring,
    draftConfig,
    setDraftConfig,
    draftStartTime,
    draftEndTime,
    dayShortcut,
    selectionMode,
    handleOpen,
    handleClose,
    handleSelectionModeChange,
    handleShortcutChange,
    handleHourRangeChange,
    handleTimesChange,
    handleSubmit,
    bookedDays,
    conflictDateKeys,
    recurringOkDateKeys,
    estimatedPriceInEuros,
    isPreviewLoading,
    quantity,
  }
}
