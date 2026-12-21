import { Button, HStack, Stack, Text } from '@chakra-ui/react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'

import { isPeriodTooLong, MAX_PERIOD_DAYS } from '../results/availabilityBatch'
import type { SearchState } from '../searchParams'
import type { UpdateSearch } from '../useTrackedSearchParams'
import { DateRangeField } from './DateRangeField'
import {
  type DateRange,
  nextSevenDays,
  nextWeekend,
  sameDates,
  thisWeekend,
  toIsoDay,
} from './datesFacet'
import { useFacetHeading } from './FacetSectionContext'

type Props = {
  state: Pick<SearchState, 'from' | 'to'>
  updateSearch: UpdateSearch
  /** Clock of the shortcuts (tests). */
  now?: Date
}

const KEY = 'pooling.search.v2.facets.dates'

/**
 * When the material is needed: a period picked in a calendar, shortcuts ("this weekend", "next
 * weekend", "next 7 days") and "flexible dates" (no date). The dates never filter the results:
 * each result tells whether it is free over them (pills on the rows and pins), and the section
 * says so.
 */
export const DatesFacet = ({ state, updateSearch, now }: Props) => {
  const { t } = useTranslation()
  const { headingId, heading } = useFacetHeading(t(`${KEY}.label`))
  const helpId = useId()
  const limitId = useId()
  const today = now ?? new Date()
  const hasDates = state.from !== null || state.to !== null
  const tooLong = isPeriodTooLong(state)
  const describedBy = tooLong ? `${limitId} ${helpId}` : helpId
  const shortcuts: Array<{ key: string; range: DateRange }> = [
    { key: 'weekend', range: thisWeekend(today) },
    { key: 'nextWeekend', range: nextWeekend(today) },
    { key: 'nextSevenDays', range: nextSevenDays(today) },
  ]
  const shortcut = {
    size: 'xs',
    variant: 'outline',
    rounded: 'full',
    minH: '8',
    px: 3,
    borderWidth: '2px',
    borderColor: 'border',
    bg: 'bg.panel',
    color: 'fg',
    fontWeight: 'bold',
    _pressed: { bg: 'bg.inverted', color: 'fg.inverted', borderColor: 'fg' },
  } as const

  return (
    <Stack as="section" gap={2} aria-labelledby={headingId}>
      {heading}
      <DateRangeField
        from={state.from}
        to={state.to}
        min={toIsoDay(today)}
        describedBy={describedBy}
        onApply={(range) => updateSearch(range)}
      />
      <HStack gap={2} wrap="wrap">
        {shortcuts.map(({ key, range }) => (
          <Button
            key={key}
            {...shortcut}
            aria-pressed={sameDates(state, range)}
            onClick={() => updateSearch(range)}
          >
            {t(`${KEY}.${key}`)}
          </Button>
        ))}
        <Button
          {...shortcut}
          disabled={!hasDates}
          onClick={() => updateSearch({ from: null, to: null })}
        >
          {t(`${KEY}.flexible`)}
        </Button>
      </HStack>
      <div>
        {/* Mounted empty, so that the limit is announced when it appears. */}
        <div role="status">
          {tooLong && (
            <Text id={limitId} textStyle="xs" color="fg.warning" mb={1}>
              {t(`${KEY}.tooLong`, { count: MAX_PERIOD_DAYS })}
            </Text>
          )}
        </div>
        <Text id={helpId} textStyle="xs" color="fg.muted">
          {t(`${KEY}.help`)}
        </Text>
      </div>
    </Stack>
  )
}
