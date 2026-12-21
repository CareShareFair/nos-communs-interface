import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import {
  ALL_PERIOD_TYPES,
  AvailabilityScope,
  getPeriodTypeLabelKey,
  PeriodConfig,
} from '@/domain/pooling/periodConfig'
import { BookingDocumentKind, RentalPeriodType } from '@/graphql/api/generated'

export interface UseConditionSummariesProps {
  pricingMode: 'simple' | 'periods'
  simplePrice: number
  simplePeriodType: RentalPeriodType
  periodConfig: PeriodConfig
  securityDepositInCents: number | null
  currencySymbol: string

  durationLimitEnabled?: boolean
  quantityLimitEnabled?: boolean
  minQuantity?: number | null
  maxQuantity?: number | null
  delayLimitEnabled?: boolean
  minBookingDelay?: number | null
  maxBookingDelay?: number | null

  availabilityScope?: AvailabilityScope | null

  bookingDocumentKindOverride?: BookingDocumentKind | null
  forcedBookingDocumentKind?: BookingDocumentKind | null
  policyDerivedBookingDocumentKind?: BookingDocumentKind | null
  requireValidInsurance?: boolean
}

export function useConditionSummaries({
  pricingMode,
  simplePrice,
  simplePeriodType,
  periodConfig,
  securityDepositInCents,
  currencySymbol,
  durationLimitEnabled,
  quantityLimitEnabled,
  minQuantity,
  maxQuantity,
  delayLimitEnabled,
  minBookingDelay,
  maxBookingDelay,
  availabilityScope,
  bookingDocumentKindOverride,
  forcedBookingDocumentKind,
  policyDerivedBookingDocumentKind,
  requireValidInsurance,
}: UseConditionSummariesProps) {
  const { t } = useTranslation()

  return useMemo(() => {
    // 1. Pricing
    const depositText = securityDepositInCents
      ? ` - Caution: ${securityDepositInCents / 100}€`
      : ''

    let pricingSummary = ''
    if (pricingMode === 'simple') {
      pricingSummary = `${simplePrice} ${currencySymbol} / ${t(
        getPeriodTypeLabelKey(simplePeriodType)
      )}${depositText}`
    } else {
      // Find the smallest enabled period
      const enabledPeriods = periodConfig.periods.filter((p) => p.enabled)
      let smallestPeriod: (typeof enabledPeriods)[0] | undefined
      for (const pt of ALL_PERIOD_TYPES) {
        smallestPeriod = enabledPeriods.find((p) => p.periodType === pt)
        if (smallestPeriod) break
      }

      if (smallestPeriod && smallestPeriod.priceInEuros != null) {
        pricingSummary = `Tarification à partir de ${smallestPeriod.priceInEuros} ${currencySymbol} / ${t(
          getPeriodTypeLabelKey(smallestPeriod.periodType)
        )}${depositText}`
      } else {
        pricingSummary = `${t('pooling.form.conditions.pricingMode.periods')}${depositText}`
      }
    }

    // 2. Limits
    const limitsSummaryParts: string[] = []

    const getDurationUnitTrans = (unit: string | null) => {
      if (!unit) return ''
      switch (unit) {
        case 'HOUR':
          return 'heures'
        case 'DAY':
          return 'jours'
        case 'MONTH':
          return 'mois'
        case 'YEAR':
          return 'années'
        default:
          return ''
      }
    }

    // Duration
    if (
      durationLimitEnabled &&
      (periodConfig.minDuration != null || periodConfig.maxDuration != null)
    ) {
      const minText =
        periodConfig.minDuration != null
          ? `Min: ${periodConfig.minDuration} ${getDurationUnitTrans(periodConfig.minDurationUnit)}`
          : ''
      const maxText =
        periodConfig.maxDuration != null
          ? `Max: ${periodConfig.maxDuration} ${getDurationUnitTrans(periodConfig.maxDurationUnit)}`
          : ''
      if (minText && maxText) {
        limitsSummaryParts.push(`${minText} - ${maxText}`)
      } else if (minText) {
        limitsSummaryParts.push(minText)
      } else if (maxText) {
        limitsSummaryParts.push(maxText)
      }
    }

    // Quantity
    if (quantityLimitEnabled && (minQuantity != null || maxQuantity != null)) {
      // "4 unités max"
      if (maxQuantity != null) {
        limitsSummaryParts.push(`${maxQuantity} unités max`)
      }
      if (minQuantity != null) {
        limitsSummaryParts.push(`${minQuantity} unités min`)
      }
    }

    // Booking delay
    if (
      delayLimitEnabled &&
      (minBookingDelay != null || maxBookingDelay != null)
    ) {
      if (minBookingDelay != null) {
        limitsSummaryParts.push(`Délai min: ${minBookingDelay} jours`)
      }
      if (maxBookingDelay != null) {
        limitsSummaryParts.push(`Délai max: ${maxBookingDelay} jours`)
      }
    }

    const limitsSummary =
      limitsSummaryParts.length > 0
        ? limitsSummaryParts.join(' - ')
        : t('pooling.form.conditions.groups.limits.noLimits')

    // 3. Access
    let accessSummary = ''
    if (availabilityScope === 'MEMBER_ONLY') {
      accessSummary = 'Membres seulement'
    } else if (availabilityScope === 'COMMUNITY_ONLY') {
      accessSummary = 'Communautés seulement'
    } else {
      accessSummary = 'Accès ouvert'
    }

    // 4. Documents
    const documentsSummaryParts: string[] = []

    let docKind: BookingDocumentKind | null = forcedBookingDocumentKind ?? null
    if (!forcedBookingDocumentKind) {
      docKind = bookingDocumentKindOverride ?? null
    }

    if (docKind === BookingDocumentKind.Contract) {
      documentsSummaryParts.push('Contrat')
    } else if (docKind === BookingDocumentKind.Report) {
      documentsSummaryParts.push('Rapport')
    }
    if (requireValidInsurance) {
      documentsSummaryParts.push('RC')
    }
    const documentsSummary =
      documentsSummaryParts.length > 0
        ? documentsSummaryParts.join(' - ')
        : t('pooling.form.conditions.bookingDocument.none')

    return {
      pricingSummary,
      limitsSummary,
      accessSummary,
      documentsSummary,
    }
  }, [
    pricingMode,
    simplePrice,
    simplePeriodType,
    periodConfig,
    securityDepositInCents,
    currencySymbol,
    durationLimitEnabled,
    quantityLimitEnabled,
    minQuantity,
    maxQuantity,
    delayLimitEnabled,
    minBookingDelay,
    maxBookingDelay,
    availabilityScope,
    bookingDocumentKindOverride,
    forcedBookingDocumentKind,
    policyDerivedBookingDocumentKind,
    requireValidInsurance,
    t,
  ])
}
