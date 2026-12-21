/**
 * Advance-booking delay window (COM-194).
 *
 * Computes the selectable date window from the min/max booking delays
 * (in days) configured on a MaterialPricing. Dates outside this window
 * are disabled in the booking calendar.
 */

const toLocalDateKey = (date: Date): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export interface SelectableWindow {
  /** First selectable day (local YYYY-MM-DD), null when no minimum delay */
  minSelectableDate: string | null
  /** Last selectable day (local YYYY-MM-DD), null when no maximum delay */
  maxSelectableDate: string | null
}

/**
 * Returns the selectable window as local YYYY-MM-DD bounds:
 * today + minDelay days .. today + maxDelay days (both inclusive).
 */
export const computeSelectableWindow = (
  minDelay: number | null | undefined,
  maxDelay: number | null | undefined,
  today: Date = new Date()
): SelectableWindow => {
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate())

  const addDays = (days: number): Date => {
    const d = new Date(base)
    d.setDate(d.getDate() + days)
    return d
  }

  return {
    minSelectableDate:
      minDelay != null ? toLocalDateKey(addDays(minDelay)) : null,
    maxSelectableDate:
      maxDelay != null ? toLocalDateKey(addDays(maxDelay)) : null,
  }
}
