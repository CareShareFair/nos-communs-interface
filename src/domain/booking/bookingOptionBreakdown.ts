import { moneyFormat } from '@utils/money'
import type { TFunction } from 'i18next'

import { MaterialOptionPricingType } from '@/graphql/api/generated'

export type BookingOptionBreakdownNodeSnapshot = {
  pricingTypeSnapshot: MaterialOptionPricingType
  flatFeeCentsSnapshot?: number | null
  percentOfBookingBpsSnapshot?: number | null
}

/** Pricing detail line for an option (frozen subtotal + calculation label). */
export function bookingOptionBreakdownDetail(
  t: TFunction,
  language: string,
  node: BookingOptionBreakdownNodeSnapshot,
  quantity: number,
  occurrenceCount = 1
): string | null {
  if (
    node.pricingTypeSnapshot === MaterialOptionPricingType.Flat &&
    node.flatFeeCentsSnapshot != null
  ) {
    const unitEuros = node.flatFeeCentsSnapshot / 100
    if (occurrenceCount > 1) {
      const quantityLabel = t('pooling.booking.breakdown.unit', {
        count: quantity,
      })
      return t('pooling.booking.breakdown.optionDetailFlatRecurring', {
        quantityLabel,
        occurrences: occurrenceCount,
        unitPrice: moneyFormat(unitEuros, language),
      })
    }
    return t('pooling.booking.breakdown.optionDetailFlat', {
      quantity,
      unitPrice: moneyFormat(unitEuros, language),
    })
  }
  if (
    node.pricingTypeSnapshot === MaterialOptionPricingType.PercentOfBooking &&
    node.percentOfBookingBpsSnapshot != null
  ) {
    const percent = (node.percentOfBookingBpsSnapshot / 100).toFixed(2)
    return t('pooling.booking.breakdown.optionDetailPercent', {
      quantity,
      percent,
    })
  }
  return t('pooling.booking.breakdown.optionQuantityOnly', { count: quantity })
}
