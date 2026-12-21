import type { MaterialOptionPricingType } from '@/graphql/api/generated'

/**
 * View-model for one material option in the booking flow UI.
 * Built by parents from GraphQL fragments (e.g. {@link MaterialBookingOption}
 * lines + {@link MaterialOptionShared}); field names and computed props are
 * tailored for display, not a direct GraphQL node shape.
 */
export type BookingMaterialOptionItem = {
  /** Stable list key (e.g. MaterialBookingOption line id) to avoid collisions. */
  rowKey?: string
  id: string
  title: string
  description?: string | null
  consumable: boolean
  pricingType: MaterialOptionPricingType
  flatFeeCents?: number | null
  percentOfBookingBps?: number | null
  /** First image (card thumbnail). */
  previewImageUrl?: string | null
  /** Line total in cents (confirmed / frozen booking snapshot). */
  lineTotalCents?: number | null
  /** When false: inclusion via radio cards, no quantity above 1. Default true (legacy). */
  hasStockManagement?: boolean
  optional?: boolean
  /** Physical stock when configured; surfaced on simple-option (non-quantity) cards. */
  stockQuantity?: number | null
  /** Consumable: when true, booking may exceed projected stock (no inline stock hint in picker). */
  allowBookingBeyondProjectedStock?: boolean | null
  /**
   * Accessory option: price per rental unit per grid unit (e.g. day),
   * aligned with MaterialBookingDatePeriod.unitPriceInEuros.
   */
  accessoryRateEuros?: number | null
  accessoryRatePeriodType?: string | null
  /** Accessory: linked material slug for public material page link. */
  linkedMaterialSlug?: string | null
  /**
   * Single-instance accessory: total € added when toggled included (0 → 1); drives +/- under unselected radio.
   */
  accessoryInclusionDeltaEuros?: number | null
}

export type BookingMaterialOptionsPickerProps = {
  options: BookingMaterialOptionItem[]
  value: Record<string, number>
  onChange?: (next: Record<string, number>) => void
  maxByOptionId?: Record<string, number>
  minByOptionId?: Record<string, number>
  /** Option id → qty reserved on overlapping bookings (estimate constraints). */
  overlapReservedByOptionId?: Record<string, number>
  /** When true: no quantity stepper (e.g. confirmed or cancelled booking). */
  readOnly?: boolean
  /** Hide read-only "included / not included" caption (e.g. booking recap page). */
  omitReadOnlyChoiceCaption?: boolean
  /** Number of recurring occurrences; when > 1 each card shows a "total across all occurrences" hint. */
  occurrenceCount?: number
}
