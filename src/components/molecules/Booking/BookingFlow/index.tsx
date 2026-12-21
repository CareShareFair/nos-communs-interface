import { Alert, Box, Grid, Spinner, Text, VStack } from '@chakra-ui/react'
import { useCallback, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { isDev } from '@/config/env'
import { useDevProfiler } from '@/contexts/DevProfilerContext'
import { bookingOptionBreakdownLinesFromSnapshots } from '@/domain/booking/bookingOptionSnapshots'
import { periodsToColorRanges } from '@/domain/booking/types'
import {
  useAvailablePeriods,
  useBookingActions,
  useBookingConstraints,
  useBookingEstimate,
  useBookingMaterial,
  useBookingQuantity,
  useBookingSelection,
} from '@/stores/booking/bookingStore'

import { ConstraintsInfo } from '../ConstraintsInfo'
import { SmartCalendar } from '../SmartCalendar'
import { Legend } from '../SmartCalendar/Legend'
import { PriceSidebar } from './PriceSidebar'
import { SelectionModeSwitch } from './SelectionModeSwitch'
import { SingleDayPanel } from './SingleDayPanel'
import type { BookingFlowProps } from './types'
import { useEstimateFetch } from './useEstimateFetch'
import { usePartialAvailability } from './usePartialAvailability'
import { useSelectionMode } from './useSelectionMode'

// Sentinel prefix that AvailabilityPlanning prepends to quantity-limit errors.
// Must match the constant in AvailabilityPlanning/index.tsx.
const QUANTITY_LIMIT_ERROR_MARKER = '\x00qty\x00'

export const BookingFlow = ({
  materialId,
  communityId,
  bookedDays = [],
  constraints: initialConstraints,
  availablePeriods: initialAvailablePeriods = [],
  fetchEstimate,
  availableInstanceCount,
  instanceManagementEnabled = false,
  quantityLocked = false,
  dayAvailability,
  hourAvailability,
  belowCalendar,
  formSlot,
  sidebarTopContent,
  sidebarBeforeSummary,
  estimateDependencyKey,
  overridePeriods,
  overrideOptionLines,
  conflictDateKeys,
  recurringOkDateKeys,
  recurringHourAvailability,
  suppressPartialAvailabilityUi = false,
  weekStartsOn = 1,
  operatingHoursStart,
  operatingHoursEnd,
  userMinQuantityLimit,
  userMaxQuantityLimit,
  minSelectableDate,
  maxSelectableDate,
  initialSelection,
  hidePrices = false,
}: BookingFlowProps) => {
  const { t, i18n } = useTranslation()

  const { estimate, loading, error: rawError } = useBookingEstimate()
  const isQuantityLimitError =
    typeof rawError === 'string' &&
    rawError.startsWith(QUANTITY_LIMIT_ERROR_MARKER)
  const quantityLimitError = isQuantityLimitError
    ? rawError.slice(QUANTITY_LIMIT_ERROR_MARKER.length)
    : null
  // For the generic Alert and PriceSidebar, quantity-limit errors are handled locally.
  const error = isQuantityLimitError ? null : rawError
  const { availablePeriods } = useAvailablePeriods()
  const { constraints } = useBookingConstraints()
  const { quantity } = useBookingQuantity()
  const { startDate, endDate, startTime, endTime } = useBookingSelection()
  const { initialized } = useBookingMaterial()
  const actions = useBookingActions()

  // Operating hours: constraints (from estimate) take precedence, then props, then defaults.
  const opStart = constraints?.operatingHours
    ? parseInt(constraints.operatingHours.start.split(':')[0], 10)
    : (operatingHoursStart ?? 9)
  const opEnd = constraints?.operatingHours
    ? parseInt(constraints.operatingHours.end.split(':')[0], 10)
    : (operatingHoursEnd ?? 18)
  const opSplit = opStart + Math.floor((opEnd - opStart) / 2)

  useEffect(() => {
    actions.initializeFromMaterial({
      materialId,
      communityId,
      bookedDays,
      constraints: initialConstraints,
      availablePeriods: initialAvailablePeriods,
      quantity: instanceManagementEnabled ? undefined : 1,
      initialSelection: initialSelection
        ? {
            ...initialSelection,
            // Only a unit-managed material without variants takes a quantity from the link.
            quantity:
              instanceManagementEnabled && !quantityLocked
                ? initialSelection.quantity
                : null,
            minQuantity: userMinQuantityLimit,
            maxQuantity,
          }
        : undefined,
    })
    if (!instanceManagementEnabled) actions.setQuantity(1)
    return () => {
      actions.reset()
    }
  }, [materialId, communityId, instanceManagementEnabled])

  const hasHourlyPeriod = useMemo(
    () =>
      availablePeriods.some(
        (p) => p.periodType.toLowerCase() === 'hour' && p.enabled
      ),
    [availablePeriods]
  )
  const hasHalfDayPeriod = useMemo(
    () =>
      availablePeriods.some(
        (p) => p.periodType.toLowerCase() === 'half_day' && p.enabled
      ),
    [availablePeriods]
  )

  const {
    selectionMode,
    setSelectionMode,
    dayShortcut,
    handleDayShortcutChange,
    handleHourRangeChange,
    requestedFractionalQuantity,
    effectiveHourAvailability,
    isMorningFullyBlocked,
    isAfternoonFullyBlocked,
    isFullDayFullyBlocked,
  } = useSelectionMode({
    hasHourlyPeriod,
    opStart,
    opEnd,
    opSplit,
    startDate,
    endDate,
    startTime,
    endTime,
    quantity,
    instanceManagementEnabled,
    hourAvailability,
    recurringHourAvailability,
  })

  // In recurring mode, use overridePeriods as the sole source — even if empty (loading state) —
  // to avoid showing stale single-estimate periods.
  const displayPeriods =
    overridePeriods !== undefined ? overridePeriods : estimate.periods

  const colorRanges = useMemo(
    () => periodsToColorRanges(displayPeriods),
    [displayPeriods]
  )

  const activePeriodTypes = useMemo(
    () => [...new Set(displayPeriods.map((p) => p.periodType))],
    [displayPeriods]
  )

  const breakdownOptionLines = useMemo(() => {
    if (overrideOptionLines !== undefined) return overrideOptionLines
    let snapshots = estimate.optionSnapshots
    if (overridePeriods !== undefined && overridePeriods.length > 0) {
      const occFactor = overridePeriods.length
      // The estimate may be stale and not yet reflect the selected instance count.
      // Derive the instance factor by comparing the booking quantity with how many
      // instances the estimate was actually computed with.
      const estimateInstanceCount = Math.max(
        1,
        estimate.periods[0]?.effectiveInstanceCount ?? 1
      )
      const instFactor = Math.max(
        1,
        Math.round((quantity ?? 1) / estimateInstanceCount)
      )
      snapshots = estimate.optionSnapshots.map((s) => ({
        ...s,
        quantity: s.quantity * instFactor,
        lineTotalCents: s.lineTotalCents * occFactor * instFactor,
      }))
    }
    return bookingOptionBreakdownLinesFromSnapshots(snapshots, t, i18n.language)
  }, [
    overrideOptionLines,
    estimate.optionSnapshots,
    estimate.periods,
    t,
    i18n.language,
    overridePeriods,
    quantity,
  ])

  // In recurring mode the estimate total is stale; recompute from overridePeriods + scaled options.
  const displayTotalPriceInEuros = useMemo(() => {
    if (overridePeriods === undefined || overridePeriods.length === 0) {
      return estimate.totalPriceInEuros
    }
    const periodsTotal = overridePeriods.reduce(
      (sum, p) => sum + p.priceInEuros,
      0
    )
    const optionsTotal = breakdownOptionLines.reduce(
      (sum, l) => sum + l.lineTotalEuros,
      0
    )
    return periodsTotal + optionsTotal
  }, [overridePeriods, estimate.totalPriceInEuros, breakdownOptionLines])

  // In hourly mode, dayAvailability uses fractional weights (HALF_DAY=0.5, HOUR=n/9h).
  // A day can reach available=0 (fully "booked" by weight) while hourly slots remain free
  // (e.g. all instances have morning-only bookings, leaving the afternoon open).
  // Re-derive availability from per-hour data so those days stay selectable.
  const effectiveDayAvailability = useMemo(() => {
    if (
      selectionMode !== 'single' ||
      !instanceManagementEnabled ||
      !dayAvailability
    ) {
      return dayAvailability
    }
    const effective = new Map(dayAvailability)
    for (const [dateKey, avail] of dayAvailability) {
      if (avail.available > 0) continue
      const hourMap = hourAvailability?.get(dateKey)
      if (!hourMap || hourMap.size === 0) continue
      const hourValues = [...hourMap.values()]
      const freeHoursCount = hourValues.filter((h) => h.available > 0).length
      if (freeHoursCount === 0) continue
      // Use the fraction of free hours × total so the gauge reflects partial
      // occupancy and the cell is always 'partially_booked' (available < total).
      const fractional = Math.round(
        (freeHoursCount / hourValues.length) * avail.total
      )
      effective.set(dateKey, {
        available: Math.min(Math.max(1, fractional), avail.total - 1),
        total: avail.total,
      })
    }
    return effective
  }, [
    selectionMode,
    dayAvailability,
    hourAvailability,
    instanceManagementEnabled,
  ])

  const { dump } = useDevProfiler()

  // True when the advance-booking delay window actually grays out days in the
  // calendar (min bound after today, or any max bound) — drives the legend item.
  const hasVisibleDelayWindow = useMemo(() => {
    if (maxSelectableDate) return true
    if (!minSelectableDate) return false
    const now = new Date()
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    return minSelectableDate > todayKey
  }, [minSelectableDate, maxSelectableDate])

  const hasOverridePeriods = overridePeriods !== undefined

  const { estimateSyncPending } = useEstimateFetch({
    startDate,
    endDate,
    startTime,
    endTime,
    quantity,
    materialId,
    communityId,
    estimateDependencyKey,
    hasOverridePeriods,
    fetchEstimate,
  })

  // Dump a snapshot of the full booking state each time a meaningful field changes.
  const _dumpKey = `${startDate}|${endDate}|${startTime}|${endTime}|${quantity}|${estimate.id}|${estimate.totalPriceInCents}|${loading}|${selectionMode}|${overridePeriods?.length ?? -1}|${conflictDateKeys?.size ?? 0}|${recurringOkDateKeys?.size ?? 0}|${estimateSyncPending}|${hasOverridePeriods}`
  useEffect(() => {
    if (!isDev) return
    const canSubmit =
      estimate.id !== null && estimate.periods.length > 0 && !loading && !error
    dump('booking:state', {
      selection: {
        mode: selectionMode,
        startDate,
        endDate,
        startTime,
        endTime,
        quantity,
      },
      estimate: {
        id: estimate.id,
        status: estimate.status,
        totalPriceInCents: estimate.totalPriceInCents,
        totalPriceInEuros: estimate.totalPriceInEuros,
        periods: estimate.periods,
        optionSnapshots: estimate.optionSnapshots,
      },
      material: {
        materialId,
        communityId,
        availablePeriods,
      },
      constraints,
      recurring:
        overridePeriods !== undefined
          ? {
              isRecurringMode: true,
              overridePeriodsCount: overridePeriods.length,
              overridePeriods,
              conflictCount: conflictDateKeys?.size ?? 0,
              okCount: recurringOkDateKeys?.size ?? 0,
            }
          : { isRecurringMode: false },
      ui: {
        loading,
        error,
        canSubmit,
        hasOverridePeriods,
        estimateSyncPending,
        displayPeriodsCount: displayPeriods.length,
      },
    })
  }, [_dumpKey])

  const _availDumpKey = `${selectionMode}|${instanceManagementEnabled}|${dayAvailability?.size ?? -1}|${hourAvailability?.size ?? -1}|${effectiveDayAvailability?.size ?? -1}`
  useEffect(() => {
    if (!isDev) return
    const dayEntries = dayAvailability
      ? Object.fromEntries(
          [...dayAvailability.entries()].map(([k, v]) => [k, v])
        )
      : null
    const hourEntries = hourAvailability
      ? Object.fromEntries(
          [...hourAvailability.entries()].map(([dateKey, hourMap]) => [
            dateKey,
            Object.fromEntries([...hourMap.entries()]),
          ])
        )
      : null
    const effectiveEntries = effectiveDayAvailability
      ? Object.fromEntries(
          [...effectiveDayAvailability.entries()].map(([k, v]) => [k, v])
        )
      : null
    dump('booking:availability', {
      selectionMode,
      instanceManagementEnabled,
      dayAvailabilitySize: dayAvailability?.size ?? null,
      hourAvailabilitySize: hourAvailability?.size ?? null,
      effectiveDayAvailabilitySize: effectiveDayAvailability?.size ?? null,
      dayAvailability: dayEntries,
      hourAvailability: hourEntries,
      effectiveDayAvailability: effectiveEntries,
    })
  }, [_availDumpKey])

  const handleDatesChange = useCallback(
    (start: string | null, end: string | null) => {
      if (selectionMode === 'single' && start) {
        actions.setDates(start, start)
        if (dayShortcut === 'hour') {
          const dayHourAvail = hourAvailability?.get(start.split('T')[0])
          let firstFreeHour = opStart
          if (dayHourAvail) {
            for (let h = opStart; h < opEnd; h++) {
              const avail = dayHourAvail.get(h)
              if (!avail || avail.available > 0) {
                firstFreeHour = h
                break
              }
            }
          }
          const p = (n: number) => String(n).padStart(2, '0')
          actions.setTimes(
            `${p(firstFreeHour)}:00`,
            `${p(firstFreeHour + 1)}:00`
          )
        }
        return
      }

      if (overridePeriods?.length && start && startDate && endDate) {
        // In recurring mode, preserve the original booking duration when shifting start date.
        const rawStart = start.split('T')[0]
        const durationMs =
          new Date(endDate.split('T')[0]).getTime() -
          new Date(startDate.split('T')[0]).getTime()
        const shifted = new Date(new Date(rawStart).getTime() + durationMs)
        const p = (n: number) => String(n).padStart(2, '0')
        const rawEnd = `${shifted.getFullYear()}-${p(shifted.getMonth() + 1)}-${p(shifted.getDate())}`
        actions.setDates(rawStart, rawEnd)
      } else if (overridePeriods !== undefined && start && !end) {
        // In recurring mode the SmartCalendar always receives startDate=null, so it never
        // completes the range on its own — a single click only provides start. Complete the
        // single-day selection immediately so useRecurrenceSlots can fire.
        actions.setDates(start, start)
      } else {
        actions.setDates(start, end)
      }
    },
    [
      actions,
      overridePeriods,
      startDate,
      endDate,
      selectionMode,
      dayShortcut,
      hourAvailability,
      opStart,
      opEnd,
    ]
  )

  const physicalMaxQuantity =
    instanceManagementEnabled && availableInstanceCount
      ? availableInstanceCount
      : 20
  const maxQuantity =
    userMaxQuantityLimit != null
      ? Math.min(physicalMaxQuantity, userMaxQuantityLimit)
      : physicalMaxQuantity

  const { hasPartialAvailability, affectedSlots, minEffectiveInstanceCount } =
    usePartialAvailability({
      displayPeriods,
      quantity,
      instanceManagementEnabled,
      locale: i18n.language,
    })

  const showPartialAvailabilityUi =
    instanceManagementEnabled &&
    hasPartialAvailability &&
    !estimateSyncPending &&
    !suppressPartialAvailabilityUi &&
    !error &&
    !quantityLimitError

  const minQuantity = userMinQuantityLimit ?? 1

  const handleQuantityChange = useCallback(
    (details: { value: string; valueAsNumber: number }) => {
      const num = Number.isNaN(details.valueAsNumber)
        ? minQuantity
        : details.valueAsNumber
      actions.setQuantity(
        Math.max(minQuantity, Math.min(maxQuantity, Math.round(num)))
      )
    },
    [actions, minQuantity, maxQuantity]
  )

  if (!initialized) {
    return (
      <Box textAlign="center" py={8}>
        <Spinner size="lg" />
      </Box>
    )
  }

  const quantitySelectorProps =
    instanceManagementEnabled && !quantityLocked
      ? {
          quantity,
          maxQuantity,
          minQuantity,
          availableInstanceCount,
          userMaxQuantityLimit,
          quantityLimitError,
          loading,
          showPartialAvailabilityUi,
          minEffectiveInstanceCount,
          onValueChange: handleQuantityChange,
        }
      : undefined

  return (
    // Nos Communs (étude parcours, lot A) : sur téléphone, le récapitulatif (options,
    // total) passe AVANT le bouton d'envoi : calendrier, puis récapitulatif, puis envoi.
    // Sur grand écran, rien ne change (récapitulatif à droite).
    <Grid
      templateColumns={{ base: '1fr', lg: '3fr 2fr' }}
      templateRows={{ base: 'auto', lg: 'auto 1fr' }}
      templateAreas={{
        base: `"calendrier" "recapitulatif" "envoi"`,
        lg: `"calendrier recapitulatif" "envoi recapitulatif"`,
      }}
      gap={6}
    >
      {/* Left column: calendar */}
      <VStack align="stretch" gap={4} minW={0} gridArea="calendrier">
        <Box bg="white" _dark={{ bg: 'gray.900' }} borderRadius="xl" p={4}>
          <VStack align="stretch" gap={4}>
            {/* Nos Communs : consigne visible avant le calendrier. */}
            {(hasHourlyPeriod || hasHalfDayPeriod) && (
              <SelectionModeSwitch
                value={selectionMode}
                onChange={setSelectionMode}
              />
            )}
            <Text fontSize="md" fontWeight="medium">
              {hidePrices
                ? // Don ou vente : l'objet n'est pas rendu.
                  t('nosCommuns.reservation.consigneDonVente')
                : selectionMode === 'single'
                  ? t('nosCommuns.reservation.consigneJour')
                  : t('nosCommuns.reservation.consignePeriode')}
            </Text>

            <SmartCalendar
              startDate={overridePeriods !== undefined ? null : startDate}
              endDate={overridePeriods !== undefined ? null : endDate}
              conflictDateKeys={conflictDateKeys}
              recurringOkDateKeys={recurringOkDateKeys}
              bookedDays={bookedDays}
              dayAvailability={effectiveDayAvailability}
              hourAvailability={hourAvailability}
              colorRanges={colorRanges}
              monthsShown={2}
              onDatesChange={handleDatesChange}
              locale={i18n.language}
              requestedQuantity={
                instanceManagementEnabled ? (quantity ?? 1) : undefined
              }
              requestedFractionalQuantity={
                instanceManagementEnabled
                  ? requestedFractionalQuantity
                  : undefined
              }
              weekStartsOn={weekStartsOn}
              initialViewDate={startDate}
              syncViewToInitialDate={false}
              minSelectableDate={minSelectableDate}
              maxSelectableDate={maxSelectableDate}
              maxViewDate={maxSelectableDate}
              footer={
                (instanceManagementEnabled &&
                  effectiveDayAvailability &&
                  effectiveDayAvailability.size > 0) ||
                hasVisibleDelayWindow ? (
                  <Box mt={3}>
                    <Legend
                      periodTypes={[]}
                      compact
                      showPartiallyAvailable={
                        instanceManagementEnabled &&
                        !!effectiveDayAvailability &&
                        [...effectiveDayAvailability.values()].some(
                          (v) => v.available > 0 && v.available < v.total
                        )
                      }
                      showUnavailable={
                        instanceManagementEnabled &&
                        !!effectiveDayAvailability &&
                        [...effectiveDayAvailability.values()].some(
                          (v) => v.available <= 0
                        )
                      }
                      showDelayWindow={hasVisibleDelayWindow}
                    />
                  </Box>
                ) : undefined
              }
            />

            {selectionMode === 'single' && startDate && (
              <SingleDayPanel
                dayShortcut={dayShortcut}
                hasHalfDayPeriod={hasHalfDayPeriod}
                isMorningFullyBlocked={isMorningFullyBlocked}
                isAfternoonFullyBlocked={isAfternoonFullyBlocked}
                isFullDayFullyBlocked={isFullDayFullyBlocked}
                opStart={opStart}
                opEnd={opEnd}
                opSplit={opSplit}
                startTime={startTime}
                endTime={endTime}
                displayPeriods={displayPeriods}
                effectiveHourAvailability={effectiveHourAvailability}
                requestedQuantity={quantity ?? 1}
                onShortcutChange={handleDayShortcutChange}
                onHourRangeChange={handleHourRangeChange}
                onTimesChange={(s, e) => actions.setTimes(s, e)}
              />
            )}
          </VStack>
        </Box>

        {/* Nos Communs : règles de prêt, sous le calendrier : elles arrivent avec la première
            estimation et, placées au-dessus, décaleraient les jours au moment du 2e toucher. */}
        <ConstraintsInfo constraints={constraints} />

        {belowCalendar}

        {error && (
          <Alert.Root status="error">
            <Alert.Indicator />
            <Alert.Title>{error}</Alert.Title>
          </Alert.Root>
        )}
      </VStack>

      {/* Send button and summary: after the total on a phone */}
      {formSlot ? (
        <Box gridArea="envoi" minW={0}>
          {formSlot}
        </Box>
      ) : null}

      {/* Right column: price info */}
      <Box gridArea="recapitulatif" minW={0}>
        <PriceSidebar
          availablePeriods={availablePeriods}
          activePeriodTypes={activePeriodTypes}
          startDate={startDate}
          endDate={endDate}
          error={error}
          totalPriceInEuros={displayTotalPriceInEuros}
          loading={loading}
          hasEstimate={displayPeriods.length > 0}
          displayPeriods={displayPeriods}
          showPartialAvailabilityUi={showPartialAvailabilityUi}
          affectedSlots={affectedSlots}
          quantity={quantity}
          instanceManagementEnabled={instanceManagementEnabled}
          optionLines={breakdownOptionLines}
          topContent={sidebarTopContent}
          beforeSummary={sidebarBeforeSummary}
          quantitySelectorProps={quantitySelectorProps}
          hidePrices={hidePrices}
        />
      </Box>
    </Grid>
  )
}

export default BookingFlow
