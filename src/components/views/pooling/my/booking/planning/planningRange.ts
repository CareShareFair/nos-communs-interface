import { addDays, weekStart } from './planningLayout'

/** The days laid out in the planning: more than the screen shows, so that it can be dragged. */
export type PlanningRange = { start: Date; days: number }

/** Days added on the side the view nears. */
export const EXTEND_DAYS = 28
/** The range never grows beyond: the far side is dropped as the view moves on. */
export const MAX_DAYS = 26 * 7
/** How close to an end of the range the view gets before it grows. */
export const EDGE_DAYS = 10

/** Two weeks back and ten ahead of the current week. */
export function initialRange(today: Date): PlanningRange {
  return { start: addDays(weekStart(today), -14), days: 12 * 7 }
}

/**
 * Grows the range toward the end the view nears, keeping it under MAX_DAYS by dropping the far
 * side. `shift` is how many days the first column moved to the right: the view scrolls by as
 * much to stay on the same days.
 */
export function extendRange(
  range: PlanningRange,
  firstVisible: number,
  visibleDays: number
): { range: PlanningRange; shift: number } | null {
  if (firstVisible < EDGE_DAYS) {
    return {
      range: {
        start: addDays(range.start, -EXTEND_DAYS),
        days: Math.min(MAX_DAYS, range.days + EXTEND_DAYS),
      },
      shift: EXTEND_DAYS,
    }
  }
  if (firstVisible + visibleDays > range.days - EDGE_DAYS) {
    const days = range.days + EXTEND_DAYS
    const trim = Math.max(0, days - MAX_DAYS)
    return {
      range: { start: addDays(range.start, trim), days: days - trim },
      shift: trim > 0 ? -trim : 0,
    }
  }
  return null
}
