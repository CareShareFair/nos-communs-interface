import {
  Button,
  DatePicker,
  type DateValue,
  Flex,
  HStack,
  parseDate,
  Portal,
  Text,
  useBreakpointValue,
} from '@chakra-ui/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCalendarDays } from 'react-icons/lu'

import { CalendarDayTable } from './CalendarDayTable'
import { calendarTranslations } from './dateRangeTranslations'
import { formatDateRange, fromIsoDay, latestEnd, rangeOf } from './datesFacet'

const KEY = 'pooling.search.v2.facets.dates'

/** Content of a Chakra drawer, the mobile facets sheet. */
const DRAWER_CONTENT = '[data-scope="drawer"][data-part="content"]'

type Range = { from: string | null; to: string | null }

type Props = Range & {
  /** First day that can be picked (today), `YYYY-MM-DD`. */
  min: string
  describedBy: string
  onApply: (range: Range) => void
}

/** The calendar days of the dates, a single day being a one-day period. */
const toDraft = ({ from, to }: Range): DateValue[] => {
  const start = from ?? to
  if (!start) {
    return []
  }

  return [parseDate(start), parseDate(to ?? start)]
}

/**
 * One field summing up the dates ("14 → 15 juin", else "Choose dates") that opens a range
 * calendar: two months side by side on desktop, one on mobile; a start then an end, past days
 * disabled, the end bounded to the longest period the availability is told for. The choice is
 * a draft until "Apply"; "Clear" drops the dates; Escape closes and forgets the draft.
 * Keyboard: the arrows move in the calendar, Enter picks a day.
 */
export const DateRangeField = ({
  from,
  to,
  min,
  describedBy,
  onApply,
}: Props) => {
  const { t, i18n } = useTranslation()
  // Partial i18n instances (tests, early renders) fall back to French, the default locale.
  const language = i18n?.resolvedLanguage ?? i18n?.language ?? 'fr'
  const months = useBreakpointValue({ base: 1, md: 2 }) ?? 1
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  // Inside the mobile sheet, the calendar goes into the drawer, within its focus trap;
  // elsewhere into the body, above the results. Known from the mount, so that the calendar
  // is not moved once open (the portal reads a new container only from a new ref object).
  const [sheet, setSheet] = useState<HTMLElement | null>(null)
  const portal = useMemo(() => ({ current: sheet }), [sheet])
  useEffect(() => {
    setSheet(trigger.current?.closest<HTMLElement>(DRAWER_CONTENT) ?? null)
  }, [])
  const [draft, setDraft] = useState<DateValue[]>([])
  const [focused, setFocused] = useState<DateValue>(() => parseDate(min))
  // The year is told relative to the clock of the facet (`min` is its today).
  const summary = formatDateRange(from, to, language, fromIsoDay(min))
  const label = summary || t(`${KEY}.placeholder`)
  const days = draft.map((day) => day.toString())
  // Picking the end: no further than the availability can be told.
  const max = days.length === 1 ? parseDate(latestEnd(days[0])) : undefined
  const timeZone = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    []
  )
  const translations = useMemo(() => calendarTranslations(t, label), [t, label])

  const toggle = (next: boolean) => {
    if (next) {
      // The draft starts from the dates of the URL, the calendar on their month.
      const current = toDraft({ from, to })
      setDraft(current)
      setFocused(current[0] ?? parseDate(min))
    }
    setOpen(next)
  }
  const apply = () => {
    onApply(rangeOf(days))
    setOpen(false)
  }
  const clear = () => {
    setDraft([])
    onApply({ from: null, to: null })
    setOpen(false)
  }

  return (
    <DatePicker.Root
      selectionMode="range"
      size="sm"
      locale={language}
      startOfWeek={1}
      timeZone={timeZone}
      numOfMonths={months}
      min={parseDate(min)}
      max={max}
      value={draft}
      onValueChange={({ value }) => setDraft(value)}
      focusedValue={focused}
      onFocusChange={({ focusedValue }) => setFocused(focusedValue)}
      open={open}
      onOpenChange={({ open: next }) => toggle(next)}
      closeOnSelect={false}
      lazyMount
      unmountOnExit
      translations={translations}
      positioning={{ placement: 'bottom-start' }}
    >
      {/* The control anchors the calendar. */}
      <DatePicker.Control>
        <DatePicker.Trigger asChild unstyled>
          <Button
            ref={trigger}
            variant="outline"
            size="sm"
            width="full"
            minH="9"
            justifyContent="flex-start"
            gap={2}
            px={3}
            rounded="lg"
            borderWidth="2px"
            borderColor="border"
            bg="bg.panel"
            color={summary ? 'fg' : 'fg.muted'}
            fontWeight="bold"
            aria-describedby={describedBy}
            data-testid="search-facet-dates"
          >
            <LuCalendarDays aria-hidden />
            <Text as="span" truncate>
              {label}
            </Text>
          </Button>
        </DatePicker.Trigger>
      </DatePicker.Control>
      <Portal container={portal}>
        <DatePicker.Positioner>
          <DatePicker.Content
            maxW="calc(100vw - 2rem)"
            overflow="auto"
            borderWidth="2px"
            borderColor="border"
          >
            <DatePicker.View view="day">
              <DatePicker.Header />
              <Flex gap={4} align="flex-start">
                <CalendarDayTable ownMonthOnly={months > 1} />
                {months > 1 && <CalendarDayTable offset={1} ownMonthOnly />}
              </Flex>
            </DatePicker.View>
            <DatePicker.View view="month">
              <DatePicker.Header />
              <DatePicker.MonthTable />
            </DatePicker.View>
            <DatePicker.View view="year">
              <DatePicker.Header />
              <DatePicker.YearTable />
            </DatePicker.View>
            <HStack
              justify="space-between"
              pt={2}
              borderTopWidth="1px"
              borderColor="border.muted"
            >
              <Button
                variant="ghost"
                size="sm"
                minH="9"
                color="fg"
                fontWeight="bold"
                textDecoration="underline"
                textUnderlineOffset="3px"
                disabled={draft.length === 0 && from === null && to === null}
                onClick={clear}
              >
                {t(`${KEY}.clear`)}
              </Button>
              <Button
                size="sm"
                minH="9"
                rounded="full"
                borderWidth="2px"
                borderColor="fg"
                bg="brand.solid"
                color="brand.contrast"
                fontWeight="bold"
                onClick={apply}
              >
                {t(`${KEY}.apply`)}
              </Button>
            </HStack>
          </DatePicker.Content>
        </DatePicker.Positioner>
      </Portal>
    </DatePicker.Root>
  )
}
