/**
 * A booking selection to start from instead of an empty calendar: the dates and quantity a
 * search link carries to the material page (`?start=&end=&qty=`, COM-274).
 */
export interface InitialBookingSelection {
  /** First day, `YYYY-MM-DD`. */
  startDate?: string | null
  /** Last day, `YYYY-MM-DD`; the first day when absent. */
  endDate?: string | null
  /** Units wanted; bounded by `minQuantity` / `maxQuantity`. */
  quantity?: number | null
  /** Fewest units a booking may ask for (pricing `minQuantityPerUser`), 1 by default. */
  minQuantity?: number | null
  /** Most units a booking may ask for (stock, pricing `maxQuantityPerUser`). */
  maxQuantity?: number | null
}

/**
 * The quantity a selection asks for, kept within the stock and the pricing's per-user limits.
 * The lower bound wins over the upper one when they cross (a stock under the pricing minimum):
 * the booking flow then reports the shortage itself.
 */
export const boundedSelectionQuantity = (
  selection: Pick<
    InitialBookingSelection,
    'quantity' | 'minQuantity' | 'maxQuantity'
  >
): number | null => {
  const { quantity, minQuantity, maxQuantity } = selection
  if (quantity == null || !Number.isFinite(quantity)) {
    return null
  }
  const min = Math.max(1, minQuantity ?? 1)
  const capped =
    maxQuantity != null && maxQuantity >= 1
      ? Math.min(Math.round(quantity), maxQuantity)
      : Math.round(quantity)

  return Math.max(min, capped)
}
