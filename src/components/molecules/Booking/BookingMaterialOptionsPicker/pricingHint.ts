import { moneyFormat } from '@utils/money'

import { MaterialOptionPricingType } from '@/graphql/api/generated'

import { accessoryPeriodShortI18nKey } from './accessoryPeriodI18n'
import type { BookingMaterialOptionItem } from './types'

type Translate = (key: string, opts?: Record<string, unknown>) => string

export function bookingMaterialOptionPricingHint(
  n: BookingMaterialOptionItem,
  t: Translate,
  language: string
): string | null {
  if (
    n.accessoryRateEuros != null &&
    Number.isFinite(n.accessoryRateEuros) &&
    n.accessoryRatePeriodType != null
  ) {
    return t('pooling.booking.addons.pricingAccessoryPerUnitPerPeriod', {
      amount: moneyFormat(n.accessoryRateEuros, language),
      period: t(accessoryPeriodShortI18nKey(n.accessoryRatePeriodType)),
    })
  }
  if (
    n.pricingType === MaterialOptionPricingType.Flat &&
    n.flatFeeCents != null
  ) {
    return t('pooling.booking.addons.pricingFlat', {
      amount: (n.flatFeeCents / 100).toFixed(2),
    })
  }
  if (
    n.pricingType === MaterialOptionPricingType.PercentOfBooking &&
    n.percentOfBookingBps != null
  ) {
    return t('pooling.booking.addons.pricingPercent', {
      percent: (n.percentOfBookingBps / 100).toFixed(2),
    })
  }
  return null
}
