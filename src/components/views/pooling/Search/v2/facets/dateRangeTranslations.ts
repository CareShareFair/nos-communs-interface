import type { DatePickerRootProps } from '@chakra-ui/react'
import type { TFunction } from 'i18next'

const KEY = 'pooling.search.v2.facets.dates'

type Translations = NonNullable<DatePickerRootProps['translations']>
type DayCellState = Parameters<NonNullable<Translations['dayCell']>>[0]
type View = Parameters<NonNullable<Translations['prevTrigger']>>[0]

/** What the previous / next buttons move by, in each view of the calendar. */
const STEP: Record<View, string> = {
  day: 'Month',
  month: 'Year',
  year: 'Decade',
}

/** The state a day is announced with, its date (`valueText`, in the locale) after it. */
const dayCellKey = (state: DayCellState): string => {
  if (!state.selectable) {
    return 'unavailable'
  }
  if (state.firstInRange && state.lastInRange) {
    return 'selected'
  }
  if (state.firstInRange) {
    return 'rangeStart'
  }
  if (state.lastInRange) {
    return 'rangeEnd'
  }
  if (state.inRange) {
    return 'inRange'
  }

  return state.selected ? 'selected' : 'choose'
}

/**
 * Accessible names of the calendar, in the language of the interface: Zag would otherwise
 * fall back to its English defaults for whatever is not given (the days among them).
 */
export const calendarTranslations = (
  t: TFunction,
  triggerLabel: string
): Translations => ({
  trigger: () => triggerLabel,
  content: t(`${KEY}.calendar`),
  prevTrigger: (view) => t(`${KEY}.previous${STEP[view]}`),
  nextTrigger: (view) => t(`${KEY}.next${STEP[view]}`),
  // The year view has no further view: its trigger only tells the decade shown.
  viewTrigger: (_view, nextView) =>
    t(
      `${KEY}.${nextView === 'month' ? 'pickMonth' : nextView === 'year' ? 'pickYear' : 'decade'}`
    ),
  dayCell: (state) =>
    t(`${KEY}.day.${dayCellKey(state)}`, { date: state.valueText }),
})
