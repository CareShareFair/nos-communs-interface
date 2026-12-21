import type { PeriodColor } from '@/domain/booking/types'

import type { DayCellState } from './DayCell'

export interface DayCellColorInput {
  state: DayCellState
  periodColor?: PeriodColor | null
  isCurrentMonth?: boolean
  isConflict?: boolean
  isRecurringOk?: boolean
  /** Disabled because of the advance-booking delay window (explained, focusable). */
  isDelayDisabled?: boolean
}

const isStartOrEnd = (state: DayCellState) =>
  state === 'start' || state === 'end'

const isInSelection = (state: DayCellState) =>
  state === 'selected' || isStartOrEnd(state)

/**
 * Whether a period colour is the brand one (the `day` period, or a selection with no period).
 *
 * A brand step could carry a white number as well — `brand.700` gives 5.15:1 under white for
 * Communo's yellow — but the brand disc wears the colour the network actually picked
 * (`brand.solid`), with the label derived for that colour (`brand.contrast`, ≥ 4.5:1 by
 * construction, see `deriveOnBrand`). Any other period uses its own 700 step under white.
 */
const isBrandPeriod = (periodColor: PeriodColor) =>
  periodColor.bg.startsWith('brand.')

/**
 * The tone that stands for a period wherever it is marked: the start/end disc, and the swatches
 * of the legend and of the day tooltip, so the three always agree.
 *
 * Non-brand periods use their `text` step (700) rather than their `bg` step (500): every 500
 * step failed 4.5:1 under a white number, every 700 step passes. The disc is identical in both
 * colour modes, and so is its label, so the pairing holds in light and dark alike.
 */
export const getPeriodMarkerColor = (periodColor?: PeriodColor | null) =>
  periodColor && !isBrandPeriod(periodColor) ? periodColor.text : 'brand.solid'

/** Fill of the disc drawn behind a start/end day number, or undefined on any other day. */
export const getMarkerBg = ({
  state,
  periodColor,
}: DayCellColorInput): string | undefined => {
  if (!isStartOrEnd(state)) return undefined
  return getPeriodMarkerColor(periodColor)
}

/**
 * Ring drawn around a brand start/end disc, or undefined when none is needed.
 *
 * `brand.solid` is the colour as picked, at whatever lightness the network chose, so nothing
 * keeps it apart from the pale band behind it — Communo's own yellow on the old `brand.400`
 * band was the very same `#FFDE59`, and the disc vanished. The ring is a ramp step at a fixed
 * lightness far from the band it sits on, so the disc's edge always stands out, whatever colour
 * was picked:
 * - no period: the band is `brand.subtle` (100 light / 900 dark), the ring `brand.fg`
 *   (800 light / 300 dark);
 * - the brand (day) period: the band is its `bgLight` (100) in both modes, the ring its `text`
 *   step (700).
 *
 * Non-brand discs are a 700 step on a 100 band and need no ring.
 */
export const getMarkerRing = ({
  state,
  periodColor,
}: DayCellColorInput): string | undefined => {
  if (!isStartOrEnd(state)) return undefined
  if (!periodColor) return 'brand.fg'
  return isBrandPeriod(periodColor) ? periodColor.text : undefined
}

/**
 * Fill of a day inside the selection band when no period colours it: the mode-aware pale brand
 * step, never the brand colour itself, which is what the start/end disc wears.
 */
export const SELECTION_BAND_BG = 'brand.subtle'

/**
 * Colour of the day number. Mode-dependent tokens only where the cell has no fill of its own
 * (disabled days sit on the panel, whose colour flips with the mode).
 */
export const getTextColor = ({
  state,
  periodColor,
  isCurrentMonth = true,
  isConflict = false,
  isRecurringOk = false,
  isDelayDisabled = false,
}: DayCellColorInput): string => {
  // Past or unavailable: greyed in both modes. `gray.300` alone stayed bright on a dark panel.
  if (state === 'disabled') return isDelayDisabled ? 'gray.500' : 'fg.subtle'
  if (state === 'booked') return 'red.500'
  if (!isCurrentMonth) return 'gray.400'
  if (isStartOrEnd(state)) {
    return periodColor && !isBrandPeriod(periodColor)
      ? 'white'
      : 'brand.contrast'
  }
  if (isInSelection(state) && periodColor) return periodColor.text
  // On the mode-aware `brand.subtle` band: the mode-aware foreground.
  if (isInSelection(state)) return 'fg'
  if (isConflict) return 'orange.800'
  if (isRecurringOk) return 'green.700'
  if (periodColor && (state === 'normal' || state === 'partially_booked'))
    return 'gray.800'
  if (state === 'hover') return 'gray.800'
  return 'inherit'
}
