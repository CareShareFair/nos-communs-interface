import { useApolloClient, useMutation, useQuery } from '@apollo/client/react'
import { Box, Heading, HStack, Text, VStack } from '@chakra-ui/react'
import React, {
  Dispatch,
  type ReactNode,
  SetStateAction,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import { LuArrowLeft } from 'react-icons/lu'

import { refetchActiveApolloQueries } from '@/apollo/refetchActiveQueries'
import { BookingFlow } from '@/components/molecules/Booking/BookingFlow'
import type { BookingFlowProps } from '@/components/molecules/Booking/BookingFlow/types'
import {
  type BookingMaterialOptionItem,
  BookingMaterialOptionsPicker,
} from '@/components/molecules/Booking/BookingMaterialOptionsPicker'
import { MaterialContextBanner } from '@/components/molecules/Booking/MaterialContextBanner'
import { Button } from '@/components/ui/button'
import {
  type VariantLineDraft,
  variantLinesToInput,
} from '@/components/views/pooling/show/variants/materialVariantsUtils'
import { isDev } from '@/config/env'
import { BookingContext } from '@/contexts/BookingContext'
import { useDevProfiler } from '@/contexts/DevProfilerContext'
import { computeSelectableWindow } from '@/domain/booking/bookingDelayWindow'
import {
  bookingOptionBreakdownLinesFromSnapshots,
  type BookingOptionSnapshot,
} from '@/domain/booking/bookingOptionSnapshots'
import {
  AvailablePeriod,
  BookingConstraints,
  BookingOptionBreakdownLine,
  BookingPeriod,
} from '@/domain/booking/types'
import {
  AvailabilityPlanning__MaterialFragment,
  AvailabilityPlanningEstimateDocument,
  CreateRecurringBookingDocument,
  MaterialBookingOptionsListDocument,
  type MaterialBookingOptionsListQuery,
  MaterialOptionPricingType,
} from '@/graphql/api/generated'
import { useWeekStartDay } from '@/hooks/useWeekStartDay'
import { DATA_TOUR_RECURRING_BOOKING } from '@/productTour/tourIds'
import { useRecurringBookingTour } from '@/productTour/useRecurringBookingTour'
import {
  useBookingEstimate,
  useBookingQuantity,
  useBookingSelection,
  useBookingStore,
} from '@/stores/booking/bookingStore'
import { ButtonState } from '@/types'
import {
  accessoryInclusionTotalEuros,
  accessoryUnitRateFromUserPricingPeriods,
} from '@/utils/accessoryInclusionPreview'
import { messageIsBookingInsuranceRequired } from '@/utils/bookingInsuranceGraphqlError'
import {
  computeBookingMaterialOptionMinLineQuantity,
  computeBookingMaterialOptionQuantityCap,
  consumableOverlapReservedByOptionIdFromConstraints,
} from '@/utils/bookingMaterialOptionQuantityCap'
import { formatRecurrenceConfig } from '@/utils/formatRecurrenceRule'
import {
  materialOptionDisplayDescription,
  materialOptionDisplayTitle,
  materialOptionPreviewImageUrl,
} from '@/utils/materialOptionDisplay'
import {
  computeNthWeekday,
  getWeekdaysCoveredByPeriod,
} from '@/utils/recurrence'
import { isGiftOrSale } from '@/nosCommuns/listingType'

import { BookingSummary } from '../BookingSummary/BookingSummary'
import {
  borrowerSelectionToMutationVars,
  useBorrowerPicker,
} from '../BorrowerPicker'
import { BookingTypeSection } from './BookingTypeSection'
import { ConflictOccurrenceList } from './ConflictOccurrenceList'
import { defaultRecurrenceConfig, RecurrenceConfig } from './RecurrenceFields'
import { RecurringConflictsBanner } from './RecurringConflictsBanner'
import { RecurringConflictsDialog } from './RecurringConflictsDialog'
import { type RecurrenceSlot, useRecurrenceSlots } from './useRecurrenceSlots'
import { useRecurringConflicts } from './useRecurringConflicts'
import { useVariantEstimateFreshness } from './useVariantEstimateFreshness'

/**
 * API Platform prefixes validation messages with the field path
 * ("variantLines: Seules 0 unité(s)…"): show the sentence only.
 */
const withoutFieldPrefix = (message: string): string =>
  message.replace(/^(quantity|variantLines):\s*/i, '').trim()

// Sentinel prefix used to route quantity-limit API errors to the QuantitySelector widget.
// Must match the constant in BookingFlow/index.tsx.
export const QUANTITY_LIMIT_ERROR_MARKER = '\x00qty\x00'

/**
 * Polymorphic materialOptions node (GraphQL union) as returned by
 * MaterialBookingOptionsListQuery. This is the same discriminated union as
 * MaterialOptionPolymorphicFieldsFragment, so it is directly accepted by the
 * materialOptionDisplay* helpers.
 */
type BookingMaterialOptionQueryNode = NonNullable<
  NonNullable<
    NonNullable<
      NonNullable<
        NonNullable<
          MaterialBookingOptionsListQuery['material']
        >['materialOptions']
      >['edges']
    >[number]
  >['node']
>

export const AvailabilityPlanning = ({
  material,
  onBack,
  setStep,
  circleId,
  isOwner,
  variantLines,
  variantLinesPending = false,
  variantComposer,
  initialSelection,
}: {
  material: AvailabilityPlanning__MaterialFragment
  onBack?: () => void
  setStep: Dispatch<SetStateAction<'initial' | 'choosePeriod' | 'pending'>>
  /** Circle IRI for booking UI/store when browsing as a circle (tariff comes from API context header). */
  circleId?: string | null
  /** True if the user viewing this is an owner of the material */
  isOwner?: boolean
  /** Composition picked in `variantComposer` (COM-247); defined as soon as the material has variants. */
  variantLines?: VariantLineDraft[]
  /** The composer has changes not in `variantLines` yet (debounced): submitting now would drop them. */
  variantLinesPending?: boolean
  /** Variant composer, shown right below the calendar. */
  variantComposer?: ReactNode
  /** Dates and quantity to open the calendar on (search deep link, COM-274). */
  initialSelection?: BookingFlowProps['initialSelection']
}) => {
  const variantLinesInput = React.useMemo(
    () => (variantLines ? variantLinesToInput(variantLines) : undefined),
    [variantLines]
  )
  // With variants, an empty composition would be sent as one unit of nothing in particular.
  const variantMissing = variantLines !== undefined && !variantLinesInput
  // A request applies the estimated booking: it must carry the current composition.
  const variantLinesKey = JSON.stringify(variantLinesInput ?? null)
  const { variantEstimateStale, startEstimate } = useVariantEstimateFreshness({
    variantLinesKey,
    hasVariants: variantLines !== undefined,
    variantLinesPending,
  })
  const { t, i18n } = useTranslation()
  const client = useApolloClient()
  const weekStartsOn = useWeekStartDay()
  const [buttonState, setButtonState] = useState<null | ButtonState>(null)
  const bookingContext = React.use(BookingContext)
  const { quantity } = useBookingQuantity()
  const { startDate, endDate, startTime, endTime } = useBookingSelection()
  const { error: estimateError, estimate } = useBookingEstimate()
  const { dump } = useDevProfiler()

  const { borrower, setBorrower } = useBorrowerPicker()

  const isRecurringEnabled =
    material.mainOwnershipCircle?.recurringBookingFeature ?? false
  const [isRecurring, setIsRecurring] = useState(false)
  const [recurrenceConfig, setRecurrenceConfig] = useState<RecurrenceConfig>(
    () => ({
      ...defaultRecurrenceConfig,
      weekdays: startDate ? getWeekdaysCoveredByPeriod(startDate, endDate) : [],
    })
  )

  useRecurringBookingTour(isRecurring && isRecurringEnabled)

  const [addonQty, setAddonQty] = useState<Record<string, number>>({})

  const selectedOptionsJson = React.useMemo(() => {
    const payload = Object.entries(addonQty).filter(([, q]) => q > 0)
    return payload.length > 0
      ? JSON.stringify(
          payload.map(([materialOptionId, qty]) => ({
            materialOptionId,
            quantity: qty,
          }))
        )
      : undefined
  }, [addonQty])

  const {
    slots: recurringSlots,
    totalBookingPriceInCents,
    bookingOptionLines: recurringBookingOptionLines,
    materialBooking: recurringMaterialBooking,
    isLoading: slotsLoading,
  } = useRecurrenceSlots(
    isRecurring && !!startDate && !!endDate
      ? {
          materialId: material.id,
          startDate,
          endDate,
          quantity: quantity ?? 1,
          config: recurrenceConfig,
          selectedOptionsJson,
          variantLines: variantLinesInput,
          startTime,
          endTime,
        }
      : {
          materialId: material.id,
          startDate: null,
          endDate: null,
          quantity: quantity ?? 1,
          config: recurrenceConfig,
          selectedOptionsJson,
          variantLines: variantLinesInput,
          startTime,
          endTime,
        }
  )
  const {
    occurrences: conflictOccurrences,
    conflictCount,
    canSubmit,
    resolutions: conflictResolutions,
    resolve: resolveConflict,
    skip: skipConflict,
    skipAll: skipAllConflicts,
    buildOccurrenceOverrides,
  } = useRecurringConflicts({
    slots: isRecurring ? recurringSlots : [],
    requestedQuantity: quantity ?? 1,
    startTime: startTime ?? null,
    endTime: endTime ?? null,
  })

  const [conflictDialogOpen, setConflictDialogOpen] = useState(false)
  const [dialogInitialTotal, setDialogInitialTotal] = useState(0)
  const [dialogStartIdx, setDialogStartIdx] = useState(0)
  const [reEditOccurrence, setReEditOccurrence] = useState<
    import('./conflictTypes').OccurrenceState | null
  >(null)

  const openConflictDialog = () => {
    setReEditOccurrence(null)
    setDialogInitialTotal(conflictCount)
    setDialogStartIdx(0)
    setConflictDialogOpen(true)
  }

  const activeConflicts = conflictOccurrences.filter((o) => o.isConflict)

  const [perPeriodPriceInEuros, setPerPeriodPriceInEuros] = useState<number>(0)

  // Keep displayed total price in sync with recurring slots.
  // Priority: booking.price from API (includes options) > sum of per-slot rental prices > fallback estimate.
  useEffect(() => {
    if (!isRecurring) {
      if (perPeriodPriceInEuros === 0) return
      // Restore single-period price when switching back to one-off mode.
      useBookingStore.setState((state) => {
        state.estimate.totalPriceInEuros = perPeriodPriceInEuros
        state.estimate.totalPriceInCents = Math.round(
          perPeriodPriceInEuros * 100
        )
      })
      return
    }
    const availableSlots = recurringSlots.filter((s) => s.available)
    if (availableSlots.length === 0) return

    let totalCents: number
    if (totalBookingPriceInCents !== null) {
      // Use the authoritative total from the API (rental + options).
      totalCents = totalBookingPriceInCents
    } else {
      const hasPriceData = availableSlots.some((s) => s.priceInCents != null)
      totalCents = hasPriceData
        ? availableSlots.reduce((sum, s) => sum + (s.priceInCents ?? 0), 0)
        : Math.round(perPeriodPriceInEuros * availableSlots.length * 100)
    }

    useBookingStore.setState((state) => {
      state.estimate.totalPriceInCents = totalCents
      state.estimate.totalPriceInEuros = totalCents / 100
    })
  }, [
    isRecurring,
    recurringSlots,
    perPeriodPriceInEuros,
    totalBookingPriceInCents,
  ])

  // Build the set of available non-conflict recurring date keys (shown as green cells).
  const recurringOkDateKeys = useMemo(() => {
    if (!isRecurring || recurringSlots.length === 0) return undefined
    const conflictAndSkipKeys = new Set(
      conflictOccurrences
        .filter((o) => o.isConflict || o.status === 'skipped')
        .map((o) => o.dateKey)
    )
    const resolvedKeys = new Set(
      conflictOccurrences
        .filter((o) => o.status === 'resolved')
        .map((o) => o.dateKey)
    )
    const keys = new Set<string>(
      recurringSlots
        .filter((s) => {
          const dateKey = s.startDate.split('T')[0]
          return (
            !conflictAndSkipKeys.has(dateKey) &&
            (s.available || resolvedKeys.has(dateKey))
          )
        })
        .map((s) => s.startDate.split('T')[0])
    )
    return keys.size > 0 ? keys : undefined
  }, [isRecurring, recurringSlots, conflictOccurrences])

  // Build the set of conflict date keys for calendar warning overlay.
  const conflictDateKeys = useMemo(() => {
    if (!isRecurring) return undefined
    const keys = new Set<string>()
    for (const o of conflictOccurrences) {
      if (o.isConflict) keys.add(o.dateKey)
    }
    return keys.size > 0 ? keys : undefined
  }, [isRecurring, conflictOccurrences])

  // Synthesize BookingPeriod objects from available recurring slots so both the
  // calendar color ranges and the price breakdown use the same data source.
  // Each slot now carries its own periodType, unitPriceInCents/InEuros from the
  // backend pricing optimizer, so multi-day tariffs (weekend) are correctly displayed.
  const recurringPeriods = useMemo((): BookingPeriod[] => {
    if (!isRecurring || recurringSlots.length === 0) return []
    // estimate.periods[0] is used only as a fallback when the recurring check
    // does not return a field (rare). In recurring mode the estimate mutation is
    // not called (to prevent a backend race condition), so the template may be
    // absent on first load — use optional chaining with safe defaults instead of
    // bailing out early.
    const template = estimate.periods[0]
    return recurringSlots
      .filter((s) => s.available)
      .map((slot, idx) => {
        const slotPriceInEuros =
          slot.priceInCents != null
            ? slot.priceInCents / 100
            : (template?.priceInEuros ?? 0)
        return {
          id: `recurring-${idx}-${slot.startDate}`,
          startDate: slot.startDate,
          endDate: slot.endDate,
          periodType: slot.periodType || template?.periodType || 'day',
          quantity: slot.periodQuantity ?? 1,
          effectiveInstanceCount:
            slot.effectiveQuantity > 0
              ? slot.effectiveQuantity
              : (template?.effectiveInstanceCount ?? 1),
          unitPriceInEuros:
            slot.unitPriceInEuros ?? template?.unitPriceInEuros ?? 0,
          unitPriceInCents:
            slot.unitPriceInCents ?? template?.unitPriceInCents ?? 0,
          priceInEuros: slotPriceInEuros,
          price: slot.priceInCents ?? template?.price ?? 0,
          totalPriceInEuros: slotPriceInEuros,
        }
      })
  }, [isRecurring, recurringSlots, estimate.periods])

  const _recurringDumpKey = `${isRecurring}|${startDate}|${endDate}|${startTime}|${endTime}|${recurringSlots.length}|${recurringPeriods.length}|${estimate.periods.length}|${estimate.id}`
  useEffect(() => {
    if (!isDev) return
    dump('recurring:planning', {
      isRecurring,
      selection: { startDate, endDate, startTime, endTime },
      estimate: {
        id: estimate.id,
        periodsCount: estimate.periods.length,
        firstPeriod: estimate.periods[0] ?? null,
      },
      recurringSlots: {
        count: recurringSlots.length,
        slots: recurringSlots.map((s) => ({
          startDate: s.startDate,
          endDate: s.endDate,
          available: s.available,
          periodType: s.periodType,
          priceInCents: s.priceInCents,
        })),
      },
      recurringPeriods: {
        count: recurringPeriods.length,
        periods: recurringPeriods.map((p) => ({
          id: p.id,
          startDate: p.startDate,
          periodType: p.periodType,
          priceInEuros: p.priceInEuros,
        })),
      },
    })
  }, [_recurringDumpKey])

  const [runEstimate] = useMutation(AvailabilityPlanningEstimateDocument)
  const [createRecurringBooking] = useMutation(CreateRecurringBookingDocument)

  const { data: materialOptionsData } = useQuery(
    MaterialBookingOptionsListDocument,
    {
      variables: { id: material.id },
    }
  )

  const addonOptionNodes = useMemo(() => {
    const edges = materialOptionsData?.material?.materialOptions?.edges ?? []
    return edges
      .map((e) => e?.node)
      .filter(
        (n): n is BookingMaterialOptionQueryNode =>
          n != null && !!n.id && n.active !== false
      )
      .map((n) => {
        const tn = n.__typename
        if (tn === 'MaterialOptionConsumable') {
          return n
        }
        if (tn === 'MaterialOptionBasic') {
          return {
            ...n,
            consumable: false,
            hasStockManagement: n.hasStockManagement ?? false,
          }
        }
        return {
          ...n,
          consumable: false,
          stockQuantity: undefined,
          hasStockManagement: false,
        }
      })
  }, [materialOptionsData])

  const overlapReservedByOptionId = useMemo(
    () =>
      consumableOverlapReservedByOptionIdFromConstraints(
        bookingContext?.booking?.constraints
      ),
    [bookingContext?.booking?.constraints]
  )

  const maxQtyByOptionId = useMemo(() => {
    const m: Record<string, number> = {}
    for (const n of addonOptionNodes) {
      m[n.id] = computeBookingMaterialOptionQuantityCap({
        maxQuantityPerBooking: n.maxQuantityPerBooking,
        stockQuantity: n.stockQuantity,
        requestedUnitCount: quantity,
        hasStockManagement: n.hasStockManagement,
        consumable: n.consumable,
        allowBookingBeyondProjectedStock:
          n.__typename === 'MaterialOptionConsumable'
            ? (n.allowBookingBeyondProjectedStock ?? true)
            : undefined,
        consumableOverlappingReserved: overlapReservedByOptionId[n.id],
      })
    }
    return m
  }, [addonOptionNodes, quantity, overlapReservedByOptionId])

  const minQtyByOptionId = useMemo(() => {
    const m: Record<string, number> = {}
    for (const n of addonOptionNodes) {
      m[n.id] = computeBookingMaterialOptionMinLineQuantity({
        minQuantityPerBooking: n.minQuantityPerBooking,
        requestedUnitCount: quantity,
        hasStockManagement: n.hasStockManagement,
      })
    }
    return m
  }, [addonOptionNodes, quantity])

  const recurringOptionBreakdownLines =
    useMemo((): BookingOptionBreakdownLine[] => {
      if (!isRecurring || recurringBookingOptionLines.length === 0) return []
      // checkRecurringAvailability returns lineTotalCents for a single occurrence.
      // Multiply by the number of available slots to get the full recurring total.
      const availableCount = recurringSlots.filter((s) => s.available).length
      if (availableCount === 0) return []
      const snapshots: BookingOptionSnapshot[] =
        recurringBookingOptionLines.flatMap((line) => {
          const node = addonOptionNodes.find(
            (n) => n.id === line.materialOptionId
          )
          if (!node) return []
          // Accessory options carry no own pricing fields (priced via the
          // linked material); they snapshot as a flat line with null fees.
          const hasOwnPricing =
            node.__typename === 'MaterialOptionBasic' ||
            node.__typename === 'MaterialOptionConsumable'
              ? node
              : null
          return [
            {
              id: line.materialOptionId,
              title: materialOptionDisplayTitle(node),
              quantity: line.quantity,
              lineTotalCents: line.lineTotalCents * availableCount,
              pricingTypeSnapshot:
                hasOwnPricing?.pricingType ?? MaterialOptionPricingType.Flat,
              flatFeeCentsSnapshot: hasOwnPricing?.flatFeeCents ?? null,
              percentOfBookingBpsSnapshot:
                hasOwnPricing?.percentOfBookingBps ?? null,
            },
          ]
        })
      return bookingOptionBreakdownLinesFromSnapshots(
        snapshots,
        t,
        i18n.language
      )
    }, [
      isRecurring,
      recurringBookingOptionLines,
      recurringSlots,
      addonOptionNodes,
      t,
      i18n.language,
    ])

  const bookingLineTotalEurosByMaterialOptionId = useMemo(() => {
    const m: Record<string, number> = {}
    // In recurring mode, use option lines from the recurring availability check (correct total duration).
    if (isRecurring && recurringBookingOptionLines.length > 0) {
      for (const line of recurringBookingOptionLines) {
        m[line.materialOptionId] = line.lineTotalCents / 100
      }
      return m
    }
    const edges = bookingContext?.booking?.bookingOptions?.edges
    if (!edges) {
      return m
    }
    for (const e of edges) {
      const node = e?.node
      const moId = node?.materialOption?.id
      if (!node || !moId || (node.quantity ?? 0) < 1) {
        continue
      }
      const cents = node.lineTotalCents
      if (typeof cents === 'number' && cents > 0) {
        m[moId] = cents / 100
      }
    }
    return m
  }, [
    isRecurring,
    recurringBookingOptionLines,
    bookingContext?.booking?.bookingOptions?.edges,
  ])

  /** Accessory grid label from latest estimate when a line exists. */
  const accessoryRateFromEstimateByMaterialOptionId = useMemo(() => {
    const m: Record<string, { euros: number; periodType: string }> = {}
    const edges = bookingContext?.booking?.bookingOptions?.edges
    if (!edges) {
      return m
    }
    for (const e of edges) {
      const node = e?.node
      const moId = node?.materialOption?.id
      if (
        !node ||
        !moId ||
        node.materialOption?.__typename !== 'MaterialOptionAccessory'
      ) {
        continue
      }
      const p0 = node.accessoryBooking?.periods?.[0] as
        | {
            unitPriceInEuros?: number | null
            periodType?: string | null
          }
        | undefined
      const u = p0?.unitPriceInEuros
      if (typeof u === 'number' && Number.isFinite(u)) {
        m[moId] = { euros: u, periodType: p0?.periodType || 'day' }
      }
    }
    return m
  }, [bookingContext?.booking?.bookingOptions?.edges])

  const bookingAddonCardOptions = useMemo((): BookingMaterialOptionItem[] => {
    return addonOptionNodes.map((n) => {
      const previewImageUrl = materialOptionPreviewImageUrl(n)
      const linkedMaterialSlug =
        n.__typename === 'MaterialOptionAccessory'
          ? n.linkedMaterial?.slug?.trim() || null
          : null
      let accessoryRateEuros: number | undefined
      let accessoryRatePeriodType: string | undefined
      let accessoryInclusionDeltaEuros: number | null = null
      if (n.__typename === 'MaterialOptionAccessory' && linkedMaterialSlug) {
        const fromBookingLine = bookingLineTotalEurosByMaterialOptionId[n.id]
        const rateFromEstimate =
          accessoryRateFromEstimateByMaterialOptionId[n.id]
        const rateFromGrid = accessoryUnitRateFromUserPricingPeriods(
          n.linkedMaterial?.userPricingPeriods
        )
        const rate = rateFromEstimate ?? rateFromGrid
        if (rate) {
          accessoryRateEuros = rate.euros
          accessoryRatePeriodType = rate.periodType
        }
        if (fromBookingLine != null && fromBookingLine > 0) {
          accessoryInclusionDeltaEuros = fromBookingLine
        } else if (rateFromGrid) {
          accessoryInclusionDeltaEuros = accessoryInclusionTotalEuros(
            rateFromGrid.euros,
            rateFromGrid.periodType,
            startDate,
            endDate,
            startTime,
            endTime
          )
        }
      }
      return {
        id: n.id,
        title: materialOptionDisplayTitle(n),
        description: materialOptionDisplayDescription(n),
        consumable: n.consumable ?? false,
        hasStockManagement:
          n.__typename === 'MaterialOptionConsumable'
            ? (n.hasStockManagement ?? true)
            : n.__typename === 'MaterialOptionBasic'
              ? (n.hasStockManagement ?? false)
              : false,
        stockQuantity: n.stockQuantity ?? null,
        allowBookingBeyondProjectedStock:
          n.__typename === 'MaterialOptionConsumable'
            ? (n.allowBookingBeyondProjectedStock ?? true)
            : undefined,
        optional: n.optional ?? undefined,
        pricingType:
          n.__typename === 'MaterialOptionAccessory'
            ? MaterialOptionPricingType.Flat
            : (n.pricingType ?? MaterialOptionPricingType.Flat),
        flatFeeCents:
          n.__typename === 'MaterialOptionAccessory'
            ? undefined
            : n.flatFeeCents,
        percentOfBookingBps:
          n.__typename === 'MaterialOptionAccessory'
            ? undefined
            : n.percentOfBookingBps,
        previewImageUrl,
        linkedMaterialSlug,
        accessoryRateEuros,
        accessoryRatePeriodType,
        accessoryInclusionDeltaEuros,
      }
    })
  }, [
    addonOptionNodes,
    startDate,
    endDate,
    startTime,
    endTime,
    bookingLineTotalEurosByMaterialOptionId,
    accessoryRateFromEstimateByMaterialOptionId,
  ])

  useEffect(() => {
    if (addonOptionNodes.length === 0) {
      return
    }
    setAddonQty((prev) => {
      if (Object.keys(prev).length > 0) {
        return prev
      }
      const next: Record<string, number> = {}
      for (const n of addonOptionNodes) {
        const minL = minQtyByOptionId[n.id] ?? 0
        const maxL = maxQtyByOptionId[n.id] ?? 99
        next[n.id] = Math.min(maxL, Math.max(minL, minL))
      }
      return next
    })
  }, [addonOptionNodes, maxQtyByOptionId, minQtyByOptionId])

  useEffect(() => {
    if (addonOptionNodes.length === 0) {
      return
    }
    setAddonQty((prev) => {
      if (Object.keys(prev).length === 0) {
        return prev
      }
      let changed = false
      const next = { ...prev }
      for (const n of addonOptionNodes) {
        const minL = minQtyByOptionId[n.id] ?? 0
        const maxL = maxQtyByOptionId[n.id] ?? 99
        const q = next[n.id] ?? 0
        const c = Math.min(maxL, Math.max(minL, q))
        if (c !== q) {
          next[n.id] = c
          changed = true
        }
      }
      return changed ? next : prev
    })
  }, [addonOptionNodes, maxQtyByOptionId, minQtyByOptionId, quantity])

  // Picking another variant re-runs the estimate like changing an add-on does.
  const estimateDependencyKey = JSON.stringify([
    addonQty,
    variantLinesInput ?? null,
  ])

  const totalInstanceCount = useMemo(() => {
    if (!material.instanceManagementEnabled) return 1
    // Prefer totalCount (avoids pagination cap); query may filter by status
    const totalCount = material.instances?.totalCount ?? 0
    if (totalCount > 0) return totalCount
    const eligibleStatuses = ['available', 'active']
    const fromFilter =
      material.instances?.edges?.filter((e) =>
        eligibleStatuses.includes(e.node?.status ?? '')
      ).length ?? 0
    return fromFilter > 0 ? fromFilter : 1
  }, [material.instances, material.instanceManagementEnabled])

  // Resolve operating hours from the global pricing (no circle)
  const { opStart: materialOpStart, opEnd: materialOpEnd } = useMemo(() => {
    const globalPricingNode = material.pricings?.edges?.find(
      (e) => !e?.node?.circle?.id
    )?.node
    return {
      opStart: globalPricingNode?.dayAmplitudeStartHour ?? 9,
      opEnd: globalPricingNode?.dayAmplitudeEndHour ?? 18,
    }
  }, [material.pricings])

  // Resolve per-user quantity limits from the effective pricing (circle-specific or global)
  const { userMinQuantityLimit, userMaxQuantityLimit } = useMemo(() => {
    const edges = material.pricings?.edges ?? []
    const effectiveNode = circleId
      ? (edges.find((e) => e?.node?.circle?.id === circleId)?.node ??
        edges.find((e) => !e?.node?.circle?.id)?.node)
      : edges.find((e) => !e?.node?.circle?.id)?.node
    return {
      userMinQuantityLimit: effectiveNode?.minQuantityPerUser ?? null,
      userMaxQuantityLimit: effectiveNode?.maxQuantityPerUser ?? null,
    }
  }, [material.pricings, circleId])

  // Resolve the advance-booking delay window (COM-194) with per-field fallback
  // to the global pricing (INHERIT circle pricings carry null values)
  const { minSelectableDate, maxSelectableDate } = useMemo(() => {
    const edges = material.pricings?.edges ?? []
    const globalNode = edges.find((e) => !e?.node?.circle?.id)?.node
    const circleNode = circleId
      ? edges.find((e) => e?.node?.circle?.id === circleId)?.node
      : null
    return computeSelectableWindow(
      circleNode?.minBookingDelay ?? globalNode?.minBookingDelay ?? null,
      circleNode?.maxBookingDelay ?? globalNode?.maxBookingDelay ?? null
    )
  }, [material.pricings, circleId])

  // Build per-day availability map + legacy bookedDays for fallback
  // Also builds an hourly availability map for the HourlyTimeline overlay.
  const { bookedDays, dayAvailability, hourAvailability } = useMemo(() => {
    const availability = new Map<string, { available: number; total: number }>()
    const legacyBookedDays: Date[] = []
    const bookedCountByDay = new Map<string, number>()
    // dateKey → hour (opStart–opEnd-1) → booked instance count
    const hourBookedByDay = new Map<string, Map<number, number>>()

    const OPERATING_HOURS_COUNT = materialOpEnd - materialOpStart

    const toKey = (date: Date): string => {
      const y = date.getFullYear()
      const m = String(date.getMonth() + 1).padStart(2, '0')
      const d = String(date.getDate()).padStart(2, '0')
      return `${y}-${m}-${d}`
    }

    const parseToLocalDate = (dateStr: string): Date => {
      const datePart = dateStr.split('T')[0]
      const [year, month, day] = datePart.split('-').map(Number)
      return new Date(year, month - 1, day)
    }

    // Returns the fractional day weight of a period type so that sub-day bookings
    // display a proportional share of the availability bar (HOUR = n/9, HALF_DAY = 0.5).
    const getPeriodDayWeight = (
      periodType: string | null | undefined,
      periodStartDate: string,
      periodEndDate: string
    ): number => {
      const type = (periodType ?? '').toUpperCase()
      if (type === 'HOUR') {
        const startH = parseInt(
          periodStartDate.split('T')[1]?.split(':')[0] ?? '9',
          10
        )
        const rawEndH = parseInt(
          periodEndDate.split('T')[1]?.split(':')[0] ?? '18',
          10
        )
        const endMin = parseInt(
          periodEndDate.split('T')[1]?.split(':')[1] ?? '0',
          10
        )
        const endHExclusive = endMin > 0 ? rawEndH + 1 : rawEndH
        return Math.max(1, endHExclusive - startH) / OPERATING_HOURS_COUNT
      }
      if (type === 'HALF_DAY') return 0.5
      return 1
    }

    const addBookingDays = (start: Date, end: Date, weightedQty: number) => {
      const current = new Date(start)
      while (current <= end) {
        const key = toKey(current)
        bookedCountByDay.set(
          key,
          (bookedCountByDay.get(key) ?? 0) + weightedQty
        )
        current.setDate(current.getDate() + 1)
      }
    }

    const addHourBooking = (
      dateKey: string,
      startH: number,
      endHExclusive: number,
      qty: number
    ) => {
      if (!hourBookedByDay.has(dateKey)) hourBookedByDay.set(dateKey, new Map())
      const dayMap = hourBookedByDay.get(dateKey)!
      for (let h = startH; h < endHExclusive; h++) {
        dayMap.set(h, (dayMap.get(h) ?? 0) + qty)
      }
    }

    material.bookings?.edges?.forEach((edge) => {
      const booking = edge.node
      if (!booking) return
      const qty = booking.requestedQuantity ?? 1

      const hasPeriods = booking.periods && booking.periods.length > 0
      if (hasPeriods) {
        booking.periods?.forEach((period) => {
          const pStart = parseToLocalDate(period.startDate)
          const pEnd = parseToLocalDate(period.endDate)

          // Compare date parts only so that same-day hourly/half-day periods are handled correctly.
          const startDateKey = period.startDate.split('T')[0]
          const endDateKey = period.endDate.split('T')[0]
          const isSameDay = startDateKey === endDateKey

          // endDate is exclusive for multi-day periods (checkout day is not occupied).
          if (!isSameDay) pEnd.setDate(pEnd.getDate() - 1)

          // Use a fractional weight so sub-day bookings contribute proportionally to the day bar.
          const weight = getPeriodDayWeight(
            period.periodType,
            period.startDate,
            period.endDate
          )
          addBookingDays(pStart, pEnd, qty * weight)

          // Track hour-level occupancy for the HourlyTimeline overlay.
          const pType = (period.periodType ?? '').toUpperCase()
          if (pType === 'HOUR' || pType === 'HALF_DAY') {
            if (isSameDay) {
              const startH = parseInt(
                period.startDate.split('T')[1]?.split(':')[0] ??
                  String(materialOpStart),
                10
              )
              const rawEndH = parseInt(
                period.endDate.split('T')[1]?.split(':')[0] ??
                  String(materialOpEnd),
                10
              )
              const endMin = parseInt(
                period.endDate.split('T')[1]?.split(':')[1] ?? '0',
                10
              )
              const endHExclusive = endMin > 0 ? rawEndH + 1 : rawEndH
              if (startH < endHExclusive) {
                // Normal sub-day period: track specific hours
                addHourBooking(startDateKey, startH, endHExclusive, qty)
              } else {
                // Degenerate period (startDate === endDate at midnight, hours lost in DB):
                // treat as occupying the full operating day as conservative fallback.
                addHourBooking(
                  startDateKey,
                  materialOpStart,
                  materialOpEnd,
                  qty
                )
              }
            }
          } else {
            const current = new Date(pStart)
            while (current <= pEnd) {
              const currentKey = toKey(current)
              // Single-day DAY booking with specific times (sub-day billed at day rate):
              // block only the actual hours used, not the whole operating day, so that
              // the remaining hours stay visually available in hourly mode.
              if (pType === 'DAY' && isSameDay) {
                const startH = parseInt(
                  period.startDate.split('T')[1]?.split(':')[0] ?? '0',
                  10
                )
                const rawEndH = parseInt(
                  period.endDate.split('T')[1]?.split(':')[0] ?? '23',
                  10
                )
                const endMin = parseInt(
                  period.endDate.split('T')[1]?.split(':')[1] ?? '0',
                  10
                )
                const endHExclusive = endMin > 0 ? rawEndH + 1 : rawEndH
                const isFullDayPeriod = startH === 0 && rawEndH >= 23
                if (!isFullDayPeriod && startH < endHExclusive) {
                  addHourBooking(
                    currentKey,
                    Math.max(startH, materialOpStart),
                    Math.min(endHExclusive, materialOpEnd),
                    qty
                  )
                } else {
                  addHourBooking(
                    currentKey,
                    materialOpStart,
                    materialOpEnd,
                    qty
                  )
                }
              } else {
                // WEEK, WEEKEND, MONTH, YEAR, multi-day DAY: mark all operating hours.
                addHourBooking(currentKey, materialOpStart, materialOpEnd, qty)
              }
              current.setDate(current.getDate() + 1)
            }
          }
        })
      } else if (booking.startDate && booking.endDate) {
        const bStart = parseToLocalDate(booking.startDate)
        const bEnd = parseToLocalDate(booking.endDate)
        addBookingDays(bStart, bEnd, qty)
        // Bookings without periods: mark all operating hours for each day
        const current = new Date(bStart)
        while (current <= bEnd) {
          addHourBooking(toKey(current), materialOpStart, materialOpEnd, qty)
          current.setDate(current.getDate() + 1)
        }
      }
    })

    for (const [key, booked] of bookedCountByDay) {
      const avail = Math.max(0, totalInstanceCount - booked)
      availability.set(key, { available: avail, total: totalInstanceCount })
      if (avail <= 0) {
        const [y, m, d] = key.split('-').map(Number)
        legacyBookedDays.push(new Date(y, m - 1, d))
      }
    }

    // Convert raw hour booked counts to availability objects.
    // Fill ALL operating hours for each day that has at least one booking so that
    // SmartCalendar can correctly determine whether any free slot exists for a given
    // requested quantity — hours absent from hourBookedByDay are fully available.
    const hourAvail = new Map<
      string,
      Map<number, { available: number; total: number }>
    >()
    for (const [dateKey, hourMap] of hourBookedByDay) {
      const dayResult = new Map<number, { available: number; total: number }>()
      for (let h = materialOpStart; h < materialOpEnd; h++) {
        const booked = hourMap.get(h) ?? 0
        dayResult.set(h, {
          available: Math.max(0, totalInstanceCount - booked),
          total: totalInstanceCount,
        })
      }
      hourAvail.set(dateKey, dayResult)
    }

    return {
      bookedDays: legacyBookedDays,
      dayAvailability: availability,
      hourAvailability: hourAvail,
    }
  }, [material.bookings, totalInstanceCount, materialOpStart, materialOpEnd])

  // Aggregate hourly availability across all active recurring slot dates.
  const recurringHourAvailability = useMemo(() => {
    if (!isRecurring || recurringSlots.length === 0) return undefined
    const activeDateKeys = [
      ...new Set(
        recurringSlots
          .filter((s) => !conflictResolutions[s.startDate.split('T')[0]]?.skip)
          .map((s) => s.startDate.split('T')[0])
      ),
    ]
    if (activeDateKeys.length === 0) return undefined
    const result = new Map<number, { available: number; total: number }>()
    for (let h = materialOpStart; h < materialOpEnd; h++) {
      let minAvailable = totalInstanceCount
      for (const dateKey of activeDateKeys) {
        const dayMap = hourAvailability.get(dateKey)
        if (dayMap) {
          const hourData = dayMap.get(h)
          if (hourData !== undefined) {
            minAvailable = Math.min(minAvailable, hourData.available)
          }
        }
      }
      result.set(h, { available: minAvailable, total: totalInstanceCount })
    }
    return result
  }, [
    isRecurring,
    recurringSlots,
    conflictResolutions,
    hourAvailability,
    materialOpStart,
    materialOpEnd,
    totalInstanceCount,
  ])

  // Parse available periods from userPricingPeriods (best prices for user)
  const availablePeriods = useMemo((): AvailablePeriod[] => {
    // userPricingPeriods can be a JSON array or already parsed
    let periods: Array<{
      periodType?: string
      priceInCents?: number | null
      priceInEuros?: number | null
      enabled?: boolean
      isCircleSpecific?: boolean
      circle?: { id: string; name: string } | null
    }> = []

    if (material.userPricingPeriods) {
      if (typeof material.userPricingPeriods === 'string') {
        try {
          periods = JSON.parse(material.userPricingPeriods)
        } catch {
          periods = []
        }
      } else if (Array.isArray(material.userPricingPeriods)) {
        periods = material.userPricingPeriods
      }
    }

    return periods.map((p) => ({
      periodType: p?.periodType?.toLowerCase() || 'day',
      priceInCents: p?.priceInCents ?? null,
      priceInEuros: p?.priceInEuros ?? null,
      enabled: p?.enabled || false,
      isCircleSpecific: p?.isCircleSpecific || false,
      circle: p?.circle || null,
    }))
  }, [material.userPricingPeriods])

  // Parse constraints from material
  const constraints = useMemo((): BookingConstraints | null => {
    const m = material as AvailabilityPlanning__MaterialFragment & {
      minDuration?: number | null
      maxDuration?: number | null
      minDurationUnit?: string | null
      maxDurationUnit?: string | null
    }
    return {
      minDuration: m.minDuration || null,
      minDurationUnit: m.minDurationUnit || null,
      maxDuration: m.maxDuration || null,
      maxDurationUnit: m.maxDurationUnit || null,
      minBookingDelay: null, // Comes from the estimate payload
      maxBookingDelay: null, // Comes from the estimate payload
      operatingHours: null, // Will come from API
    }
  }, [material])

  // Resolve user-facing error message from API error
  const getEstimateErrorMessage = useCallback(
    (error: unknown): string => {
      // Apollo Client 4 uses CombinedGraphQLErrors with .errors; v3 used .graphQLErrors.
      if (
        error &&
        typeof error === 'object' &&
        ('errors' in error || 'graphQLErrors' in error)
      ) {
        const errObj = error as {
          errors?: Array<{ extensions?: { code?: string }; message?: string }>
          graphQLErrors?: Array<{
            extensions?: { code?: string }
            message?: string
          }>
        }
        const gql = errObj.errors ?? errObj.graphQLErrors
        const first = gql?.[0]
        const code = first?.extensions?.code
        const message = first?.message
        if (message === 'pooling.material.booking.variant.not_available') {
          return t('pooling.booking.estimate.variantNotAvailable')
        }
        if (code === 'pooling.material.booking.estimate.not_available_dates') {
          return t('pooling.booking.estimate.notEnoughInstances')
        }
        if (
          code ===
          'pooling.material.booking.estimate.quantity_exceeds_availability'
        ) {
          const raw =
            message ?? t('pooling.booking.estimate.notEnoughInstances')
          return withoutFieldPrefix(raw)
        }
        if (
          code === 'pooling.material.booking.estimate.no_pricing_configured'
        ) {
          return t('pooling.booking.estimate.noPricingConfigured')
        }
        if (message && messageIsBookingInsuranceRequired(message)) {
          return t('pooling.booking.insuranceRequired.description')
        }
        // Tag quantity-limit errors so BookingFlow can route them to the QuantitySelector
        // instead of the generic Alert. The marker is stripped before display.
        if (message?.startsWith('requestedQuantity: ')) {
          return (
            QUANTITY_LIMIT_ERROR_MARKER +
            message.slice('requestedQuantity: '.length).trim()
          )
        }
        if (message) return withoutFieldPrefix(message)
      }
      if (error instanceof Error) return withoutFieldPrefix(error.message)
      return t('pooling.booking.estimate.toast', { context: 'error' })
    },
    [t]
  )

  // Fetch estimate function for BookingFlow
  const fetchEstimate = useCallback(
    async (params: {
      materialId: string
      communityId?: string
      startDate: string
      endDate: string
      startTime?: string
      endTime?: string
      quantity?: number
    }) => {
      let startDateTime = params.startDate
      let endDateTime = params.endDate

      // If times provided, build datetime strings
      if (params.startTime && params.endTime) {
        const pad = (s: string) => s.padStart(2, '0')
        const [sh, sm] = params.startTime.split(':')
        const [eh, em] = params.endTime.split(':')
        startDateTime = `${params.startDate.split('T')[0]}T${pad(sh)}:${pad(sm)}:00`
        endDateTime = `${params.endDate.split('T')[0]}T${pad(eh)}:${pad(em)}:00`
      }

      // Out-of-order responses: only the latest, for the composition still
      // on screen, may replace the booking.
      const request = startEstimate(variantLinesKey)

      try {
        const payload = Object.entries(addonQty).filter(([, q]) => q > 0)
        const selectedOptionsJson =
          payload.length > 0
            ? JSON.stringify(
                payload.map(([materialOptionId, quantity]) => ({
                  materialOptionId,
                  quantity,
                }))
              )
            : undefined

        const result = await runEstimate({
          variables: {
            startDate: startDateTime,
            endDate: endDateTime,
            materialId: params.materialId,
            quantity: params.quantity ?? quantity ?? 1,
            selectedOptionsJson,
            variantLines: variantLinesInput,
            ...borrowerSelectionToMutationVars(borrower),
          },
        })

        const booking = result.data?.estimateMaterialBooking?.materialBooking

        if (!booking) {
          throw new Error(
            t('pooling.booking.estimate.toast', { context: 'error' })
          )
        }

        const singlePeriodEuros =
          booking.priceInEuros || (booking.price ? booking.price / 100 : 0)
        if (request.isLatest()) {
          bookingContext?.setBooking(booking)
          request.markEstimated()
          setPerPeriodPriceInEuros(singlePeriodEuros)
        }

        return {
          id: booking.id,
          price: booking.price || 0,
          priceInEuros: singlePeriodEuros,
          periods: booking.periods || [],
          constraints: booking.constraints,
          bookingOptions: booking.bookingOptions,
          // Note: availablePeriods should always come from material.userPricingPeriods
          // and should not be passed from estimate result
          status: booking.status,
        }
      } catch (err) {
        if (request.isLatest()) bookingContext?.setBooking(undefined)
        throw new Error(getEstimateErrorMessage(err))
      }
    },
    [
      estimate,
      bookingContext,
      t,
      quantity,
      getEstimateErrorMessage,
      addonQty,
      variantLinesInput,
      variantLinesKey,
      startEstimate,
    ]
  )

  const handleRecurrenceStartDateChange = useCallback(
    (newStart: string, newEnd: string) => {
      useBookingStore.setState({ startDate: newStart, endDate: newEnd })
    },
    []
  )

  // When startDate changes in recurring mode (e.g. user clicks a day in the main calendar),
  // reset manually-selected weekdays so they are re-derived from the new period.
  const prevStartDateRef = React.useRef(startDate)
  useEffect(() => {
    if (!isRecurring) return
    const startChanged = startDate !== prevStartDateRef.current
    prevStartDateRef.current = startDate
    if (startChanged || recurrenceConfig.weekdays.length === 0) {
      const defaultWeekdays = startDate
        ? getWeekdaysCoveredByPeriod(startDate, endDate)
        : []
      setRecurrenceConfig((prev) => ({ ...prev, weekdays: defaultWeekdays }))
    }
  }, [startDate, endDate, isRecurring, recurrenceConfig.weekdays.length])

  const handleRecurringSubmit = useCallback(
    async (data?: { message?: string; ownerNote?: string | null }) => {
      if (!startDate || !endDate) return

      const dateOnlyStart = startDate.split('T')[0]
      const dateOnlyEnd = endDate.split('T')[0]

      // Include the time component when a specific hourly slot is selected, so the
      // backend generates occurrences with the correct duration and hourly pricing —
      // same logic as buildVars in useRecurrenceSlots.ts.
      const pad = (s: string) => s.padStart(2, '0')
      const rawStart =
        startTime && endTime
          ? `${dateOnlyStart}T${pad(startTime.split(':')[0])}:${pad(startTime.split(':')[1] ?? '00')}:00`
          : dateOnlyStart
      const rawEnd =
        startTime && endTime
          ? `${dateOnlyEnd}T${pad(endTime.split(':')[0])}:${pad(endTime.split(':')[1] ?? '00')}:00`
          : dateOnlyEnd

      let nthWeekdayPosition: number | undefined
      let nthWeekdayDay: number | undefined

      if (
        recurrenceConfig.intervalUnit === 'month' &&
        recurrenceConfig.monthlyMode === 'nth_weekday'
      ) {
        const nth = computeNthWeekday(dateOnlyStart)
        nthWeekdayPosition = nth.position
        nthWeekdayDay = nth.isoDow
      }

      setButtonState({
        loading: true,
        loadingText: t('pooling.show.booking.summary.button.pending'),
        bgGradient: 'linear(to-l, purple.400, pink.400)',
        color: 'white',
      })

      try {
        const result = await createRecurringBooking({
          variables: {
            materialId: material.id,
            startDate: rawStart,
            endDate: rawEnd,
            quantity: quantity ?? 1,
            recurrenceIntervalUnit: recurrenceConfig.intervalUnit,
            recurrenceIntervalValue: recurrenceConfig.intervalValue,
            recurrenceMonthlyMode:
              recurrenceConfig.intervalUnit === 'month'
                ? recurrenceConfig.monthlyMode
                : undefined,
            recurrenceNthWeekdayPosition: nthWeekdayPosition,
            recurrenceNthWeekdayDay: nthWeekdayDay,
            until:
              recurrenceConfig.endMode === 'until'
                ? (recurrenceConfig.until ?? undefined)
                : undefined,
            occurrenceCount:
              recurrenceConfig.endMode === 'count'
                ? recurrenceConfig.occurrenceCount
                : undefined,
            recurrenceWeekdays:
              recurrenceConfig.intervalUnit === 'week' &&
              recurrenceConfig.weekdays.length > 0
                ? recurrenceConfig.weekdays
                : undefined,
            occurrenceOverrides: buildOccurrenceOverrides() || undefined,
            selectedOptionsJson: selectedOptionsJson || undefined,
            variantLines: variantLinesInput,
            ownerNote: data?.ownerNote ?? undefined,
            ...borrowerSelectionToMutationVars(borrower),
          },
        })

        const recurringRes =
          result.data?.createRecurringBookingResult?.recurringBookingResult
        if (recurringRes) {
          // Store the human-readable recurrence label so MaterialShowView can
          // display it in the BookingCard toast instead of the single-period dates.
          if (startDate) {
            useBookingStore.setState({
              pendingRecurringLabel: formatRecurrenceConfig(
                recurrenceConfig,
                startDate,
                i18n.language,
                t,
                startTime,
                endTime
              ),
            })
          }
          // Update the booking context with the actual recurring booking so the
          // success toast in MaterialShowView links to the correct booking detail.
          // groupId is a plain string IRI (not the blank-node GraphQL ID) — safe to use for navigation.
          if (bookingContext?.booking) {
            bookingContext.setBooking({
              ...bookingContext.booking,
              id: recurringRes.groupId,
              // `confirmed` when someone managing the material booked it directly.
              status: recurringRes.status || 'pending',
            })
          }
          refetchActiveApolloQueries(client)
          setStep('pending')
          setButtonState(null)
        }
      } catch {
        // error handled by Apollo / toast layer
        setButtonState(null)
      }
    },
    [
      startDate,
      endDate,
      quantity,
      material.id,
      recurrenceConfig,
      createRecurringBooking,
      buildOccurrenceOverrides,
      t,
      i18n,
      setStep,
      bookingContext,
    ]
  )

  const sidebarTopContent = isRecurringEnabled ? (
    <BookingTypeSection
      isRecurring={isRecurring}
      onRecurringChange={setIsRecurring}
      config={recurrenceConfig}
      onConfigChange={setRecurrenceConfig}
      startDate={startDate}
      endDate={endDate}
      startTime={startTime}
      endTime={endTime}
      onStartDateChange={handleRecurrenceStartDateChange}
      weekStartsOn={weekStartsOn}
    />
  ) : undefined

  // Build the form slot content
  const formSlotContent = (
    <VStack align="stretch" gap={4}>
      {isRecurring ? (
        <>
          {/* Conflict banner + list — only shown when at least one occurrence is/was in conflict and slots are up to date */}
          {!slotsLoading &&
            conflictOccurrences.some((o) => o.status !== 'ok') && (
              <VStack align="stretch" gap={2}>
                <RecurringConflictsBanner
                  conflictCount={conflictCount}
                  totalOccurrences={recurringSlots.length}
                  onOpenDialog={openConflictDialog}
                  onSkipAll={skipAllConflicts}
                />
                <ConflictOccurrenceList
                  occurrences={conflictOccurrences}
                  onOpenDialogAt={(dateKey) => {
                    const occ = conflictOccurrences.find(
                      (o) => o.dateKey === dateKey
                    )
                    if (occ?.status === 'resolved') {
                      setReEditOccurrence(occ)
                      setConflictDialogOpen(true)
                    } else {
                      setReEditOccurrence(null)
                      const idx = activeConflicts.findIndex(
                        (c) => c.dateKey === dateKey
                      )
                      setDialogInitialTotal(conflictCount)
                      setConflictDialogOpen(true)
                      setDialogStartIdx(Math.max(0, idx))
                    }
                  }}
                  onSkip={skipConflict}
                />
              </VStack>
            )}

          {(recurringMaterialBooking || bookingContext?.booking) &&
          !estimateError ? (
            <BookingSummary
              booking={recurringMaterialBooking ?? bookingContext!.booking!}
              material={material}
              setButtonState={setButtonState}
              buttonState={buttonState}
              setStep={setStep}
              isRecurring={true}
              recurrenceConfig={recurrenceConfig}
              recurringSlots={recurringSlots.map((slot) => {
                const dateKey = slot.startDate.split('T')[0]
                const resolution = conflictResolutions[dateKey]
                return {
                  ...slot,
                  skipped: resolution?.skip ?? false,
                  overrideStartTime: resolution?.startTime ?? null,
                  overrideEndTime: resolution?.endTime ?? null,
                  overrideQuantity: resolution?.quantity ?? null,
                }
              })}
              startTime={startTime}
              endTime={endTime}
              onApply={handleRecurringSubmit}
              submitDisabled={
                !canSubmit || variantMissing || variantLinesPending
              }
              submitDisabledReason={
                variantMissing
                  ? t('pooling.booking.estimate.pickVariant')
                  : !canSubmit
                    ? t('pooling.booking.recurrence.conflicts.submitBlocked')
                    : variantLinesPending
                      ? t('pooling.booking.estimate.updating')
                      : undefined
              }
              isOwner={isOwner}
              borrower={borrower}
              onBorrowerChange={setBorrower}
            />
          ) : null}
        </>
      ) : bookingContext?.booking && !estimateError ? (
        <BookingSummary
          booking={bookingContext.booking}
          material={material}
          setButtonState={setButtonState}
          buttonState={buttonState}
          setStep={setStep}
          startTime={startTime}
          endTime={endTime}
          isOwner={isOwner}
          borrower={borrower}
          onBorrowerChange={setBorrower}
          submitDisabled={variantMissing || variantEstimateStale}
          submitDisabledReason={
            variantMissing
              ? t('pooling.booking.estimate.pickVariant')
              : variantEstimateStale
                ? t('pooling.booking.estimate.updating')
                : undefined
          }
        />
      ) : null}
    </VStack>
  )

  const addonsSidebar =
    bookingAddonCardOptions.length > 0 ? (
      <BookingMaterialOptionsPicker
        options={bookingAddonCardOptions}
        value={addonQty}
        onChange={setAddonQty}
        maxByOptionId={maxQtyByOptionId}
        minByOptionId={minQtyByOptionId}
        overlapReservedByOptionId={overlapReservedByOptionId}
      />
    ) : undefined

  return (
    <VStack align="stretch" gap={4} w="full">
      {/* Conflict resolution dialog for recurring bookings */}
      {isRecurring && (
        <RecurringConflictsDialog
          isOpen={conflictDialogOpen}
          onClose={() => {
            setConflictDialogOpen(false)
            setReEditOccurrence(null)
          }}
          reEditOccurrence={reEditOccurrence}
          conflicts={activeConflicts}
          totalConflictsWhenOpened={dialogInitialTotal}
          totalOccurrences={recurringSlots.length}
          startIdx={dialogStartIdx}
          requestedQuantity={quantity ?? 1}
          totalUnits={totalInstanceCount}
          hourAvailability={hourAvailability}
          operatingStart={materialOpStart}
          operatingEnd={materialOpEnd}
          onResolve={resolveConflict}
          onSkip={skipConflict}
        />
      )}

      {/* Header with back button and title */}
      <HStack justify="space-between" align="center">
        {onBack && (
          <Button variant="ghost" onClick={onBack} size="sm">
            <LuArrowLeft />
            {t('global:back')}
          </Button>
        )}
        <Heading
          as="h2"
          size="lg"
          flex={1}
          textAlign={onBack ? 'center' : 'left'}
        >
          {t('pooling.show.booking.choosePeriod.title')}
        </Heading>
        {onBack && <Box w="80px" />} {/* Spacer for centering */}
      </HStack>

      {/* Material Context Banner */}
      <MaterialContextBanner material={material} />

      {/* Main booking flow with form in left column */}
      <Box data-tour={DATA_TOUR_RECURRING_BOOKING.calendarArea}>
        <BookingFlow
          materialId={material.id}
          // Nos Communs (chantier 6) : un don ou une vente n'a pas de tarif de prêt.
          hidePrices={isGiftOrSale(
            (material as { listingType?: string | null }).listingType
          )}
          communityId={circleId ?? undefined}
          estimateDependencyKey={estimateDependencyKey}
          quantityLocked={variantLines !== undefined}
          bookedDays={bookedDays}
          dayAvailability={
            material.instanceManagementEnabled ? dayAvailability : undefined
          }
          hourAvailability={
            material.instanceManagementEnabled ? hourAvailability : undefined
          }
          constraints={constraints}
          availablePeriods={availablePeriods}
          availableInstanceCount={totalInstanceCount}
          instanceManagementEnabled={
            material.instanceManagementEnabled ?? false
          }
          fetchEstimate={fetchEstimate}
          belowCalendar={variantComposer}
          formSlot={formSlotContent}
          sidebarTopContent={sidebarTopContent}
          sidebarBeforeSummary={addonsSidebar}
          overridePeriods={isRecurring ? recurringPeriods : undefined}
          overrideOptionLines={
            isRecurring && recurringOptionBreakdownLines.length > 0
              ? recurringOptionBreakdownLines
              : undefined
          }
          conflictDateKeys={conflictDateKeys}
          recurringOkDateKeys={recurringOkDateKeys}
          recurringHourAvailability={recurringHourAvailability}
          suppressPartialAvailabilityUi={isRecurring}
          weekStartsOn={weekStartsOn}
          operatingHoursStart={materialOpStart}
          operatingHoursEnd={materialOpEnd}
          userMinQuantityLimit={userMinQuantityLimit}
          userMaxQuantityLimit={userMaxQuantityLimit}
          minSelectableDate={minSelectableDate}
          maxSelectableDate={maxSelectableDate}
          initialSelection={initialSelection}
        />
      </Box>
    </VStack>
  )
}
