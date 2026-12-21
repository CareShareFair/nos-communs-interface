import { differenceInCalendarDays, parseISO } from 'date-fns'

export function calendarInclusiveBookingDays(
  start: string,
  end: string
): number {
  const s = parseISO(start.slice(0, 10))
  const e = parseISO(end.slice(0, 10))
  return Math.max(1, differenceInCalendarDays(e, s) + 1)
}

type RawPeriod = {
  periodType?: string
  priceInCents?: number | null
  priceInEuros?: number | null
  enabled?: boolean
}

export function parseUserPricingPeriodsJson(raw: unknown): RawPeriod[] {
  if (raw == null) return []
  let periods: unknown[] = []
  if (typeof raw === 'string') {
    try {
      periods = JSON.parse(raw) as unknown[]
    } catch {
      return []
    }
  } else if (Array.isArray(raw)) {
    periods = raw
  } else {
    return []
  }
  return periods.filter(
    (p): p is RawPeriod => p != null && typeof p === 'object'
  )
}

function euroFromPeriod(p: RawPeriod): number | null {
  if (typeof p.priceInEuros === 'number' && Number.isFinite(p.priceInEuros)) {
    return p.priceInEuros
  }
  if (typeof p.priceInCents === 'number' && Number.isFinite(p.priceInCents)) {
    return p.priceInCents / 100
  }
  return null
}

/**
 * Unit rate for an accessory from linked material “user” pricing grid; prefers `day` period.
 */
export function accessoryUnitRateFromUserPricingPeriods(
  raw: unknown
): { euros: number; periodType: string } | null {
  const periods = parseUserPricingPeriodsJson(raw)
  const enabled = periods.filter((p) => p.enabled && euroFromPeriod(p) != null)
  if (enabled.length === 0) {
    return null
  }
  const day = enabled.find((p) => (p.periodType?.toLowerCase() ?? '') === 'day')
  const chosen = day ?? enabled[0]!
  const euros = euroFromPeriod(chosen)
  if (euros == null) {
    return null
  }
  return {
    euros,
    periodType: (chosen.periodType ?? 'day').toLowerCase(),
  }
}

function combineLocalDateAndTime(
  dateIso: string,
  timeHm: string | null | undefined
): Date | null {
  if (!timeHm || !/^\d{1,2}:\d{2}$/.test(timeHm)) {
    return null
  }
  const datePart = dateIso.split('T')[0]
  const [y, mo, d] = datePart.split('-').map(Number)
  const [h, mi] = timeHm.split(':').map(Number)
  if ([y, mo, d, h, mi].some((n) => typeof n !== 'number' || Number.isNaN(n))) {
    return null
  }
  return new Date(y, mo - 1, d, h, mi, 0, 0)
}

function bookingHoursRoundedUp(
  startDate: string,
  endDate: string,
  startTime?: string | null,
  endTime?: string | null
): number | null {
  const s = combineLocalDateAndTime(startDate, startTime ?? null)
  const e = combineLocalDateAndTime(endDate, endTime ?? null)
  if (!s || !e) {
    return null
  }
  const ms = e.getTime() - s.getTime()
  if (!Number.isFinite(ms) || ms <= 0) {
    return null
  }
  return Math.max(1, Math.ceil(ms / 3_600_000))
}

export function extractHHMFromIso(iso: string): string | null {
  const part = iso.split('T')[1]
  if (!part || part.length < 5) {
    return null
  }
  const hm = part.slice(0, 5)
  return /^\d{2}:\d{2}$/.test(hm) ? hm : null
}

/**
 * Total VAT-inclusive amount (euros) added to the booking when accessory is included (one line, quantity 1).
 */
export function accessoryInclusionTotalEuros(
  unitEuros: number,
  periodType: string,
  startDate: string | null | undefined,
  endDate: string | null | undefined,
  startTime?: string | null,
  endTime?: string | null
): number | null {
  if (!startDate || !endDate) {
    return null
  }
  const p = periodType.toLowerCase().replace(/-/g, '_')
  const days = calendarInclusiveBookingDays(startDate, endDate)

  switch (p) {
    case 'hour': {
      const h = bookingHoursRoundedUp(startDate, endDate, startTime, endTime)
      return h == null ? null : unitEuros * h
    }
    case 'half_day':
      return unitEuros * Math.max(1, days * 2)
    case 'day':
      return unitEuros * days
    case 'weekend':
      return unitEuros * Math.max(1, Math.ceil(days / 2))
    case 'week':
      return unitEuros * Math.max(1, Math.ceil(days / 7))
    case 'month':
      return unitEuros * Math.max(1, Math.ceil(days / 30))
    case 'year':
      return unitEuros * Math.max(1, Math.ceil(days / 365))
    default:
      return unitEuros * days
  }
}
