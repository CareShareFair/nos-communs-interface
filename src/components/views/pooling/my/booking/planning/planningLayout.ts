const DAY = 86_400_000

/** Local midnight of a date. */
export function startOfDay(date: Date): Date {
  const day = new Date(date)
  day.setHours(0, 0, 0, 0)
  return day
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

/** Whole local days from `from` to `to`. */
export function dayIndex(from: Date, to: Date): number {
  return Math.round(
    (startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY
  )
}

/** The Monday of the week of `date`: a planning window starts on a week. */
export function weekStart(date: Date): Date {
  const day = startOfDay(date)
  const offset = (day.getDay() + 6) % 7
  return addDays(day, -offset)
}

export type PlanningOccurrence = {
  id: string
  position: number
  startDate: string
  endDate: string
  status: string
  pickedUpAt?: string | null
  returnedAt?: string | null
}

export type PlanningBooking = {
  id: string
  status: string
  startDate: string
  endDate: string
  pickedUpAt?: string | null
  occurrences?: (PlanningOccurrence | null)[] | null
  requestedQuantity: number
  hasAvailabilityConflict?: boolean | null
  material?: {
    id: string
    slug: string
    name?: string | null
    images?: {
      edges?: ({ node?: { contentUrl?: string | null } | null } | null)[] | null
    } | null
  } | null
  user?: {
    fullname: string
    avatar?: { contentUrl?: string | null } | null
  } | null
  circle?: {
    name: string
    logo?: { contentUrl?: string | null } | null
  } | null
}

/** The first picture of a booking's material, if it has one. */
export function materialPicture(booking: PlanningBooking): string | undefined {
  return booking.material?.images?.edges?.[0]?.node?.contentUrl ?? undefined
}

export type BookingSlot = {
  booking: PlanningBooking
  occurrence?: PlanningOccurrence
  startDate: string
  endDate: string
  pickedUpAt?: string | null
  returnedAt?: string | null
}

/** Unfolds a recurring booking into its active occurrences, or a single slot for a one-off booking. */
export function expandBookingSlots(bookings: PlanningBooking[]): BookingSlot[] {
  const slots: BookingSlot[] = []
  for (const booking of bookings) {
    const raw = (booking.occurrences ?? []).filter(
      (occ): occ is PlanningOccurrence => occ != null
    )
    if (raw.length > 0) {
      for (const occ of raw) {
        if (occ.status === 'canceled') continue
        slots.push({
          booking,
          occurrence: occ,
          startDate: occ.startDate,
          endDate: occ.endDate,
          pickedUpAt: occ.pickedUpAt,
          returnedAt: occ.returnedAt,
        })
      }
    } else {
      slots.push({
        booking,
        startDate: booking.startDate,
        endDate: booking.endDate,
        pickedUpAt: booking.pickedUpAt,
        returnedAt: booking.status === 'returned' ? booking.endDate : null,
      })
    }
  }
  return slots.sort(
    (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
  )
}

export type PlanningBar = {
  booking: PlanningBooking
  occurrence?: PlanningOccurrence
  /** First and last day column the bar covers, within the window. */
  from: number
  to: number
  /** The booking goes on before or after the window. */
  clippedStart: boolean
  clippedEnd: boolean
}

export type PlanningRow = {
  materialId: string
  name: string
  /** The material's first picture, shown beside its name. */
  picture?: string
  /** Bars stacked in lanes so that two bookings of a lane never overlap. */
  lanes: PlanningBar[][]
}

/**
 * Lays a window of bookings out as a planning: one row per material (by name), each booking (or
 * active occurrence of a recurring booking) a bar from its first to its last day, bars that
 * overlap on separate lanes.
 */
export function buildPlanning(
  bookings: PlanningBooking[],
  windowStart: Date,
  days: number
): PlanningRow[] {
  const rows = new Map<string, PlanningRow>()

  for (const slot of expandBookingSlots(bookings)) {
    const { booking, occurrence } = slot
    if (!booking.material) continue
    const start = dayIndex(windowStart, new Date(slot.startDate))
    const end = dayIndex(windowStart, new Date(slot.endDate))
    if (end < 0 || start > days - 1) continue
    const bar: PlanningBar = {
      booking,
      occurrence,
      from: Math.max(0, start),
      to: Math.min(days - 1, Math.max(start, end)),
      clippedStart: start < 0,
      clippedEnd: end > days - 1,
    }

    const row = rows.get(booking.material.id) ?? {
      materialId: booking.material.id,
      name: booking.material.name ?? '',
      picture: materialPicture(booking),
      lanes: [],
    }
    rows.set(booking.material.id, row)
    const lane = row.lanes.find(
      (candidate) => candidate[candidate.length - 1].to < bar.from
    )
    if (lane) {
      lane.push(bar)
    } else {
      row.lanes.push([bar])
    }
  }

  return [...rows.values()].sort((a, b) => a.name.localeCompare(b.name))
}

/** Bookings (or occurrences) that start or end on a day: the mobile agenda. */
export function agendaOfDay(bookings: PlanningBooking[], day: Date) {
  const slots = expandBookingSlots(bookings)
  const toRow = (slot: BookingSlot): PlanningBooking =>
    slot.occurrence
      ? {
          ...slot.booking,
          startDate: slot.startDate,
          endDate: slot.endDate,
          pickedUpAt: slot.pickedUpAt,
        }
      : slot.booking

  const pickups = slots
    .filter(
      (s) =>
        s.booking.status === 'confirmed' &&
        !s.returnedAt &&
        !s.pickedUpAt &&
        dayIndex(day, new Date(s.startDate)) === 0
    )
    .map(toRow)
  const returns = slots
    .filter(
      (s) =>
        s.booking.status === 'confirmed' &&
        !s.returnedAt &&
        dayIndex(day, new Date(s.endDate)) === 0
    )
    .map(toRow)
  const requests = slots
    .filter(
      (s) =>
        (s.booking.status === 'pending' ||
          s.booking.status === 'counter_proposal') &&
        dayIndex(day, new Date(s.startDate)) === 0
    )
    .map(toRow)
  return { pickups, returns, requests }
}
