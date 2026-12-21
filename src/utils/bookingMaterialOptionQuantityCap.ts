/** Stepper max when no finite cap (e.g. consumable with allow beyond projected stock). */
export const BOOKING_MATERIAL_OPTION_NO_STEPPER_CAP = Number.MAX_SAFE_INTEGER

/** Parse estimate booking constraints from API (see EstimateResolver). Applies to consumables and basic finite stock. */
export function consumableOverlapReservedByOptionIdFromConstraints(
  constraints: unknown
): Record<string, number> {
  if (constraints == null || typeof constraints !== 'object') {
    return {}
  }
  const raw = (constraints as { consumableOverlapHints?: unknown })
    .consumableOverlapHints
  if (!Array.isArray(raw)) {
    return {}
  }
  const out: Record<string, number> = {}
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') {
      continue
    }
    const id = (entry as { materialOptionId?: string }).materialOptionId
    const q = (entry as { overlappingReservedQuantity?: number })
      .overlappingReservedQuantity
    if (id) {
      out[id] = typeof q === 'number' ? q : 0
    }
  }
  return out
}

/**
 * Upper bound for a material-option line on a booking (UI stepper max).
 * Consumables: respects {@link allowBookingBeyondProjectedStock} and overlapping reserved qty.
 * Kept in sync with backend {@see FiniteMaterialOptionStockGuard} and estimate constraints hints.
 */
export function computeBookingMaterialOptionQuantityCap(input: {
  maxQuantityPerBooking?: number | null
  stockQuantity?: number | null
  requestedUnitCount: number
  hasStockManagement?: boolean | null
  consumable?: boolean | null
  /**
   * Consumable only: when false, cap at projected stock (physical stock minus overlapping reservations).
   */
  allowBookingBeyondProjectedStock?: boolean | null
  /** Reserved quantity on other overlapping bookings (consumable). */
  consumableOverlappingReserved?: number | null
}): number {
  if (input.hasStockManagement === false) {
    return 1
  }

  const units = Math.max(1, input.requestedUnitCount)
  const reserved = Math.max(0, input.consumableOverlappingReserved ?? 0)
  const stock = input.stockQuantity
  const perUnitCeiling =
    input.maxQuantityPerBooking != null
      ? input.maxQuantityPerBooking * units
      : null

  if (input.consumable === true) {
    const allowBeyond = input.allowBookingBeyondProjectedStock === true
    if (allowBeyond) {
      if (perUnitCeiling != null) {
        return Math.max(0, perUnitCeiling)
      }
      return BOOKING_MATERIAL_OPTION_NO_STEPPER_CAP
    }

    if (stock == null) {
      return perUnitCeiling ?? BOOKING_MATERIAL_OPTION_NO_STEPPER_CAP
    }

    const projected = Math.max(0, stock - reserved)
    if (perUnitCeiling != null) {
      return Math.max(0, Math.min(perUnitCeiling, projected))
    }
    return projected
  }

  // Basic (non-consumable) finite stock: same rule as {@link FiniteMaterialOptionStockGuard}
  let cap = perUnitCeiling ?? 999
  if (stock != null) {
    const reserved = Math.max(0, input.consumableOverlappingReserved ?? 0)
    const projected = Math.max(0, stock - reserved)
    cap = Math.min(cap, projected)
  }
  return Math.max(0, cap)
}

/**
 * Minimum line quantity for a material option (matches backend
 * {@see MaterialBookingOptionsApplicationService::effectiveMinOptionLineQuantity}).
 */
export function computeBookingMaterialOptionMinLineQuantity(input: {
  minQuantityPerBooking?: number | null
  requestedUnitCount: number
  hasStockManagement?: boolean | null
}): number {
  const perUnit = Math.max(0, input.minQuantityPerBooking ?? 0)
  if (input.hasStockManagement === false) {
    return Math.min(1, perUnit)
  }
  const units = Math.max(1, input.requestedUnitCount)
  return perUnit * units
}
