/** Pure helpers for the fleet instance month timeline (Resource Guru style). */

export type TimelineBookingPeriod = {
  id: string
  startDate: string
  endDate: string
}

export type TimelineBookingInput = {
  id: string
  status: string
  comment?: string | null
  ownerUnavailability?: boolean | null
  user?: { id: string } | null
  instances?: {
    edges?: Array<{ node?: { id: string } | null } | null> | null
  } | null
  periods?: TimelineBookingPeriod[] | null
}

export type TimelineSegmentKind = 'owner_unavailable' | 'reservation'

export type TimelineSegment = {
  bookingId: string
  periodId: string
  instanceId: string | '__aggregate__'
  dayKeys: string[]
  kind: TimelineSegmentKind
}

const toDayKey = (d: Date): string => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function parseLocalDay(dateStr: string): Date {
  const datePart = dateStr.split('T')[0]
  const [year, month, day] = datePart.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate()
}

export function monthDayKeys(year: number, monthIndex: number): string[] {
  const n = daysInMonth(year, monthIndex)
  const keys: string[] = []
  for (let d = 1; d <= n; d += 1) {
    keys.push(toDayKey(new Date(year, monthIndex, d)))
  }
  return keys
}

/** Local calendar day key for today at 00:00 (YYYY-MM-DD). */
export function getLocalTodayDayKey(): string {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return toDayKey(d)
}

/**
 * First index in the displayed month’s `dayKeys` whose date is >= today.
 * If the whole month is before today, returns `dayKeys.length` (no editable columns).
 */
export function minEditableDayIndexInMonth(dayKeys: string[]): number {
  const today = getLocalTodayDayKey()
  const i = dayKeys.findIndex((k) => k >= today)
  return i === -1 ? dayKeys.length : i
}

function enumerateDayKeysInclusive(start: Date, end: Date): string[] {
  const keys: string[] = []
  const cur = new Date(start)
  cur.setHours(0, 0, 0, 0)
  const last = new Date(end)
  last.setHours(0, 0, 0, 0)
  while (cur <= last) {
    keys.push(toDayKey(cur))
    cur.setDate(cur.getDate() + 1)
  }
  return keys
}

function intersectDayKeys(
  periodKeys: string[],
  monthKeysSet: Set<string>
): string[] {
  return periodKeys.filter((k) => monthKeysSet.has(k))
}

export function segmentKindForBooking(
  booking: TimelineBookingInput,
  currentUserId: string | undefined
): TimelineSegmentKind {
  if (booking.ownerUnavailability === true) {
    return 'owner_unavailable'
  }
  if (booking.ownerUnavailability === false) {
    return 'reservation'
  }
  if (currentUserId && booking.user?.id === currentUserId) {
    return 'owner_unavailable'
  }
  return 'reservation'
}

/**
 * Build segments for every booking period overlapping the given calendar month.
 * Bookings without linked instances produce one aggregate segment per period (all rows).
 */
export function buildTimelineSegmentsForMonth(
  bookings: TimelineBookingInput[],
  year: number,
  monthIndex: number,
  currentUserId: string | undefined
): TimelineSegment[] {
  const monthKeys = monthDayKeys(year, monthIndex)
  const monthSet = new Set(monthKeys)
  const monthStart = new Date(year, monthIndex, 1)
  const monthEnd = new Date(year, monthIndex, daysInMonth(year, monthIndex))

  const segments: TimelineSegment[] = []

  for (const booking of bookings) {
    const kind = segmentKindForBooking(booking, currentUserId)
    const periods = booking.periods ?? []
    const instanceIds =
      booking.instances?.edges
        ?.map((e) => e?.node?.id)
        .filter((id): id is string => Boolean(id)) ?? []

    for (const period of periods) {
      const pStart = parseLocalDay(period.startDate)
      const pEnd = parseLocalDay(period.endDate)
      const rangeStart = pStart > monthStart ? pStart : monthStart
      const rangeEnd = pEnd < monthEnd ? pEnd : monthEnd
      if (rangeStart > rangeEnd) continue

      const dayKeys = intersectDayKeys(
        enumerateDayKeysInclusive(rangeStart, rangeEnd),
        monthSet
      )
      if (dayKeys.length === 0) continue

      if (instanceIds.length > 0) {
        for (const instanceId of instanceIds) {
          segments.push({
            bookingId: booking.id,
            periodId: period.id,
            instanceId,
            dayKeys,
            kind,
          })
        }
      } else {
        segments.push({
          bookingId: booking.id,
          periodId: period.id,
          instanceId: '__aggregate__',
          dayKeys,
          kind,
        })
      }
    }
  }

  return segments
}

export function isDayBlockedForInstance(
  instanceId: string,
  dayKey: string,
  segments: TimelineSegment[]
): boolean {
  for (const s of segments) {
    if (!s.dayKeys.includes(dayKey)) continue
    if (s.instanceId === '__aggregate__') return true
    if (s.instanceId === instanceId) return true
  }
  return false
}

/** Segment for this instance row and day, if any (`__aggregate__` applies to every row). */
export function getSegmentForCell(
  instanceId: string,
  dayKey: string,
  segments: TimelineSegment[]
): TimelineSegment | undefined {
  return segments.find(
    (s) =>
      s.dayKeys.includes(dayKey) &&
      (s.instanceId === '__aggregate__' || s.instanceId === instanceId)
  )
}

/** True if the instance has no blocking segment on any day in [startKey, endKey] (inclusive). */
export function isInstanceFreeInRange(
  instanceId: string,
  startKey: string,
  endKey: string,
  segments: TimelineSegment[]
): boolean {
  const start = parseLocalDay(startKey)
  const end = parseLocalDay(endKey)
  const cur = new Date(start)
  while (cur <= end) {
    const key = toDayKey(cur)
    if (isDayBlockedForInstance(instanceId, key, segments)) {
      return false
    }
    cur.setDate(cur.getDate() + 1)
  }
  return true
}

function isDayEligibleForOwnerUnavailableDialog(
  instanceId: string,
  dayKey: string,
  segments: TimelineSegment[],
  ignoreBookingId: string,
  ignorePeriodId: string
): boolean {
  for (const s of segments) {
    if (!s.dayKeys.includes(dayKey)) continue
    const applies =
      s.instanceId === '__aggregate__' || s.instanceId === instanceId
    if (!applies) continue
    if (s.kind === 'reservation') return false
    if (s.kind === 'owner_unavailable') {
      if (s.bookingId === ignoreBookingId && s.periodId === ignorePeriodId) {
        continue
      }
      return false
    }
  }
  return true
}

/** Like `isInstanceFreeInRange`, but ignores the owner-unavailability block already open for editing. */
export function isInstanceEligibleForOwnerUnavailableDialog(
  instanceId: string,
  startKey: string,
  endKey: string,
  segments: TimelineSegment[],
  ignoreBookingId: string,
  ignorePeriodId: string
): boolean {
  const start = parseLocalDay(startKey)
  const end = parseLocalDay(endKey)
  const cur = new Date(start)
  while (cur <= end) {
    const key = toDayKey(cur)
    if (
      !isDayEligibleForOwnerUnavailableDialog(
        instanceId,
        key,
        segments,
        ignoreBookingId,
        ignorePeriodId
      )
    ) {
      return false
    }
    cur.setDate(cur.getDate() + 1)
  }
  return true
}

export type RectangleSelectionResult = {
  startKey: string
  endKey: string
  instanceIds: string[]
}

/** Instance IDs that are free on the whole row×day rectangle in the current month. */
export function pickRectangleInstanceSelection(
  instanceRows: { id: string }[],
  anchorRow: number,
  anchorDay: number,
  currentRow: number,
  currentDay: number,
  dayKeys: string[],
  segments: TimelineSegment[]
): RectangleSelectionResult | null {
  if (instanceRows.length === 0 || dayKeys.length === 0) {
    return null
  }
  const r0 = Math.max(0, Math.min(anchorRow, currentRow))
  const r1 = Math.min(instanceRows.length - 1, Math.max(anchorRow, currentRow))
  const d0 = Math.max(0, Math.min(anchorDay, currentDay))
  const d1 = Math.min(dayKeys.length - 1, Math.max(anchorDay, currentDay))
  const startKey = dayKeys[d0]
  const endKey = dayKeys[d1]
  const instanceIds: string[] = []
  for (let r = r0; r <= r1; r += 1) {
    const id = instanceRows[r]?.id
    if (!id) continue
    if (isInstanceFreeInRange(id, startKey, endKey, segments)) {
      instanceIds.push(id)
    }
  }
  if (instanceIds.length === 0) {
    return null
  }
  return { startKey, endKey, instanceIds }
}

/** Cell rectangle as row × day indices in the current grid page / month. */
export type GridRect = {
  rowMin: number
  rowMax: number
  dayMin: number
  dayMax: number
}

/** Bounding box of all cells in the owner-unavailability block (same booking + period) on the current page. */
export function buildOwnerUnavailabilityBlockRect(
  bookingId: string,
  periodId: string,
  instanceRows: { id: string }[],
  dayKeys: string[],
  segments: TimelineSegment[]
): GridRect | null {
  const dayToIndex = new Map(dayKeys.map((k, i) => [k, i]))
  let rowMin = Infinity
  let rowMax = -Infinity
  let dayMin = Infinity
  let dayMax = -Infinity
  let found = false

  for (const s of segments) {
    if (s.bookingId !== bookingId || s.periodId !== periodId) continue
    if (s.kind !== 'owner_unavailable') continue
    found = true

    if (s.instanceId === '__aggregate__') {
      rowMin = Math.min(rowMin, 0)
      rowMax = Math.max(rowMax, Math.max(0, instanceRows.length - 1))
    } else {
      const ri = instanceRows.findIndex((r) => r.id === s.instanceId)
      if (ri >= 0) {
        rowMin = Math.min(rowMin, ri)
        rowMax = Math.max(rowMax, ri)
      }
    }
    for (const dk of s.dayKeys) {
      const di = dayToIndex.get(dk)
      if (di !== undefined) {
        dayMin = Math.min(dayMin, di)
        dayMax = Math.max(dayMax, di)
      }
    }
  }

  if (!found || rowMin === Infinity || dayMin === Infinity) {
    return null
  }
  return { rowMin, rowMax, dayMin, dayMax }
}

/** Valid when every cell is empty or already in the same owner-unavailability block (not a reservation or another unavailability). */
export function isRectValidForOwnerEdit(
  rect: GridRect,
  bookingId: string,
  periodId: string,
  instanceRows: { id: string }[],
  dayKeys: string[],
  segments: TimelineSegment[]
): boolean {
  for (let r = rect.rowMin; r <= rect.rowMax; r += 1) {
    const id = instanceRows[r]?.id
    if (!id) return false
    for (let d = rect.dayMin; d <= rect.dayMax; d += 1) {
      const key = dayKeys[d]
      if (!key) return false
      const seg = getSegmentForCell(id, key, segments)
      if (!seg) continue
      if (seg.kind === 'reservation') return false
      if (
        seg.kind === 'owner_unavailable' &&
        (seg.bookingId !== bookingId || seg.periodId !== periodId)
      ) {
        return false
      }
    }
  }
  return true
}

export function normalizeGridRectIndices(
  r0: number,
  r1: number,
  d0: number,
  d1: number,
  maxRowIndex: number,
  maxDayIndex: number
): GridRect | null {
  const rowMin = Math.max(0, Math.min(r0, r1))
  const rowMax = Math.min(maxRowIndex, Math.max(r0, r1))
  const dayMin = Math.max(0, Math.min(d0, d1))
  const dayMax = Math.min(maxDayIndex, Math.max(d0, d1))
  if (rowMin > rowMax || dayMin > dayMax) {
    return null
  }
  return { rowMin, rowMax, dayMin, dayMax }
}

/** Every cell in the rectangle must be free (no segment for that instance + day). */
export function isGridRectangleAllFree(
  rect: GridRect,
  instanceRows: { id: string }[],
  dayKeys: string[],
  segments: TimelineSegment[]
): boolean {
  for (let r = rect.rowMin; r <= rect.rowMax; r += 1) {
    const id = instanceRows[r]?.id
    if (!id) return false
    for (let d = rect.dayMin; d <= rect.dayMax; d += 1) {
      const key = dayKeys[d]
      if (!key) return false
      if (getSegmentForCell(id, key, segments)) {
        return false
      }
    }
  }
  return true
}
