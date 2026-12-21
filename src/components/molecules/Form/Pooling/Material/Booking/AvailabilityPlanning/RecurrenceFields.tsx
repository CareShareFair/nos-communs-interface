import {
  Button,
  DatePickerContent,
  DatePickerControl,
  DatePickerDayTable,
  DatePickerHeader,
  DatePickerInput,
  DatePickerMonthTable,
  DatePickerPositioner,
  DatePickerRoot,
  DatePickerTrigger,
  DatePickerView,
  DatePickerYearTable,
  type DateValue,
  Field,
  HStack,
  IconButton,
  parseDate,
  Portal,
  Text,
  VStack,
} from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuCalendar } from 'react-icons/lu'

import { InputGroup } from '@/components/ui/input-group'
import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'
import { NumberInputField, NumberInputRoot } from '@/components/ui/number-input'
import { RadioCardItem, RadioCardRoot } from '@/components/ui/radio-card'
import {
  computeNthWeekday,
  getWeekdaysCoveredByPeriod,
  ISO_TO_WEEKDAY,
  type RecurrenceConfig,
  type WeekdayName,
} from '@/utils/recurrence'

// Re-export for backward compatibility with importers of this module
export type { RecurrenceConfig, WeekdayName } from '@/utils/recurrence'
export { defaultRecurrenceConfig } from '@/utils/recurrence'

const today = parseDate(new Date().toISOString().split('T')[0])

function toDateValue(dateStr: string | null | undefined) {
  if (!dateStr) return today
  return parseDate(dateStr.split('T')[0])
}

const weekRowHoverCss = {
  '& table tbody tr:hover td': {
    bg: 'bg.muted',
  },
}

interface RecurrenceDatePickerProps {
  pickerKey: string
  locale: string
  weekStartsOn: 0 | 1
  size?: 'sm' | 'md'
  value: DateValue[]
  min?: DateValue
  defaultFocusedValue?: DateValue
  onValueChange: (details: { value: DateValue[] }) => void
  monthOnly?: boolean
  contentCss?: object
  format?: (date: DateValue) => string
}

const RecurrenceDatePicker = ({
  pickerKey,
  locale,
  weekStartsOn,
  size = 'sm',
  value,
  min,
  defaultFocusedValue,
  onValueChange,
  monthOnly = false,
  contentCss,
  format: formatProp,
}: RecurrenceDatePickerProps) => (
  <DatePickerRoot
    key={pickerKey}
    size={size}
    locale={locale}
    startOfWeek={weekStartsOn}
    value={value}
    min={min}
    defaultFocusedValue={defaultFocusedValue}
    {...(monthOnly ? { defaultView: 'month', minView: 'month' } : {})}
    {...(formatProp ? { format: formatProp } : {})}
    onValueChange={onValueChange}
    positioning={{ placement: 'bottom-start' }}
  >
    <DatePickerControl>
      <InputGroup
        endElement={
          <DatePickerTrigger asChild>
            <IconButton
              size="sm"
              variant="ghost"
              me="-2"
              aspectRatio="square"
              height="calc(100% - {spacing.2})"
              aria-label="open calendar"
            >
              <LuCalendar />
            </IconButton>
          </DatePickerTrigger>
        }
      >
        <DatePickerInput onClick={(e) => e.stopPropagation()} />
      </InputGroup>
    </DatePickerControl>
    <Portal>
      <DatePickerPositioner>
        <DatePickerContent css={contentCss}>
          {monthOnly ? (
            <>
              <DatePickerView view="month">
                <DatePickerHeader />
                <DatePickerMonthTable />
              </DatePickerView>
              <DatePickerView view="year">
                <DatePickerHeader />
                <DatePickerYearTable />
              </DatePickerView>
            </>
          ) : (
            <>
              <DatePickerView view="day">
                <DatePickerHeader />
                <DatePickerDayTable />
              </DatePickerView>
              <DatePickerView view="month">
                <DatePickerHeader />
              </DatePickerView>
              <DatePickerView view="year">
                <DatePickerHeader />
              </DatePickerView>
            </>
          )}
        </DatePickerContent>
      </DatePickerPositioner>
    </Portal>
  </DatePickerRoot>
)

interface Props {
  config: RecurrenceConfig
  onChange: (config: RecurrenceConfig) => void
  startDate: string | null
  endDate?: string | null
  /** Called when the user picks a new start date. The parent must update startDate + endDate in the store. */
  onStartDateChange?: (newStartDate: string, newEndDate: string) => void
  /** 0 = Sunday-first, 1 = Monday-first (default). */
  weekStartsOn?: 0 | 1
}

export const RecurrenceFields = ({
  config,
  onChange,
  startDate,
  endDate,
  onStartDateChange,
  weekStartsOn = 1,
}: Props) => {
  const { t, i18n } = useTranslation()

  const nthWeekdayLabel = React.useMemo(() => {
    if (!startDate) return null
    const { position, isoDow } = computeNthWeekday(startDate)
    const ordinalKey = position === -1 ? 'ordinal_last' : `ordinal_${position}`
    const ord = t(`pooling.booking.recurrence.format.${ordinalKey}`)
    const dayName = ISO_TO_WEEKDAY[isoDow - 1]
    const day = t(`pooling.booking.recurrence.day.full.${dayName}`)
    return t('pooling.booking.recurrence.format.nthWeekdayOfMonth', {
      ordinal: ord,
      day,
    })
  }, [startDate, t])

  const defaultWeekdays = React.useMemo(
    () => (startDate ? getWeekdaysCoveredByPeriod(startDate, endDate) : null),
    [startDate, endDate]
  )

  const effectiveWeekdays: WeekdayName[] =
    config.intervalUnit === 'week' &&
    config.weekdays.length === 0 &&
    defaultWeekdays !== null
      ? defaultWeekdays
      : config.weekdays

  const untilAsDateValue = config.until ? [parseDate(config.until)] : []
  const startAsDateValue = startDate ? [parseDate(startDate.split('T')[0])] : []

  const durationDays = React.useMemo(() => {
    if (!startDate || !endDate) return 0
    const [sy, sm, sd] = startDate.split('T')[0].split('-').map(Number)
    const [ey, em, ed] = endDate.split('T')[0].split('-').map(Number)
    return Math.round(
      (new Date(ey, em - 1, ed).getTime() -
        new Date(sy, sm - 1, sd).getTime()) /
        86400000
    )
  }, [startDate, endDate])

  const handleStartDatePick = React.useCallback(
    (details: { value: DateValue[] }) => {
      const d = details.value[0]
      if (!d || !onStartDateChange) return
      const pad = (n: number) => String(n).padStart(2, '0')
      const newStart = `${d.year}-${pad(d.month)}-${pad(d.day)}`
      const endObj = new Date(d.year, d.month - 1, d.day)
      endObj.setDate(endObj.getDate() + durationDays)
      const newEnd = `${endObj.getFullYear()}-${pad(endObj.getMonth() + 1)}-${pad(endObj.getDate())}`
      if (config.weekdays.length > 0) {
        onChange({ ...config, weekdays: [] })
      }
      onStartDateChange(newStart, newEnd)
    },
    [onStartDateChange, durationDays, config, onChange]
  )

  const weekdayLabels = ISO_TO_WEEKDAY.map((name) =>
    t(`pooling.booking.recurrence.day.short.${name}`)
  )

  return (
    <VStack align="stretch" gap={3}>
      <HStack align="center" gap={2}>
        <Text fontSize="sm" fontWeight="medium" whiteSpace="nowrap">
          {t('pooling.booking.recurrence.every')}
        </Text>
        <NumberInputRoot
          min={1}
          max={99}
          value={String(config.intervalValue)}
          onValueChange={(e) =>
            onChange({
              ...config,
              intervalValue: Math.max(1, Number(e.value) || 1),
            })
          }
          w="72px"
          flexShrink={0}
        >
          <NumberInputField />
        </NumberInputRoot>
        <NativeSelectRoot flex={1}>
          <NativeSelectField
            value={config.intervalUnit}
            onChange={(e) => {
              const newUnit = e.target.value as RecurrenceConfig['intervalUnit']
              let weekdays = config.weekdays
              if (
                newUnit === 'week' &&
                weekdays.length === 0 &&
                defaultWeekdays !== null
              ) {
                weekdays = defaultWeekdays
              }
              onChange({ ...config, intervalUnit: newUnit, weekdays })
            }}
          >
            <option value="week">
              {t('pooling.booking.recurrence.unit.week')}
            </option>
            <option value="month">
              {t('pooling.booking.recurrence.unit.month')}
            </option>
          </NativeSelectField>
        </NativeSelectRoot>
      </HStack>

      {config.intervalUnit === 'week' && (
        <HStack align="flex-start" gap={4} flexWrap="wrap">
          {onStartDateChange && (
            <VStack align="stretch" gap={1}>
              <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                {t('pooling.booking.recurrence.startDate')}
              </Text>
              <RecurrenceDatePicker
                pickerKey={`start-week-${startDate ?? ''}`}
                size="md"
                locale={i18n.language}
                weekStartsOn={weekStartsOn}
                value={startAsDateValue}
                defaultFocusedValue={toDateValue(startDate)}
                min={today}
                onValueChange={handleStartDatePick}
                contentCss={weekRowHoverCss}
              />
            </VStack>
          )}
          <VStack align="stretch" gap={1} flex="1 1 200px" minW={0}>
            <Text fontSize="sm" fontWeight="medium">
              {t('pooling.booking.recurrence.weekdays')}
            </Text>
            <HStack gap={1} flexWrap="wrap">
              {ISO_TO_WEEKDAY.map((name, idx) => {
                const isSelected = effectiveWeekdays.includes(name)
                return (
                  <Button
                    key={name}
                    size="sm"
                    variant={isSelected ? 'solid' : 'outline'}
                    colorPalette="brand"
                    aria-pressed={isSelected}
                    aria-label={t(
                      `pooling.booking.recurrence.day.full.${name}`
                    )}
                    w="32px"
                    h="32px"
                    p={0}
                    minW="32px"
                    fontWeight={isSelected ? 'bold' : 'normal'}
                    onClick={() => {
                      const base =
                        config.weekdays.length > 0
                          ? config.weekdays
                          : effectiveWeekdays
                      const next = isSelected
                        ? base.filter((d) => d !== name)
                        : [...base, name].sort(
                            (a, b) =>
                              ISO_TO_WEEKDAY.indexOf(a) -
                              ISO_TO_WEEKDAY.indexOf(b)
                          )
                      if (next.length === 0) return
                      onChange({ ...config, weekdays: next })
                    }}
                  >
                    {weekdayLabels[idx]}
                  </Button>
                )
              })}
            </HStack>
          </VStack>
        </HStack>
      )}

      {config.intervalUnit === 'month' && onStartDateChange && (
        <Field.Root>
          <Field.Label>{t('pooling.booking.recurrence.startDate')}</Field.Label>
          <RecurrenceDatePicker
            pickerKey={`start-month-${startDate ?? ''}`}
            locale={i18n.language}
            weekStartsOn={weekStartsOn}
            value={startAsDateValue}
            defaultFocusedValue={toDateValue(startDate)}
            min={today}
            onValueChange={handleStartDatePick}
          />
        </Field.Root>
      )}

      {config.intervalUnit === 'month' && (
        <Field.Root>
          <Field.Label>
            {t('pooling.booking.recurrence.monthlyModeLabel')}
          </Field.Label>
          <RadioCardRoot
            value={config.monthlyMode}
            onValueChange={(e) =>
              onChange({
                ...config,
                monthlyMode: e.value as RecurrenceConfig['monthlyMode'],
              })
            }
            w="full"
          >
            <HStack align="stretch" gap={2} w="full" flexWrap="wrap">
              <RadioCardItem
                flex={1}
                value="same_date"
                label={t('pooling.booking.recurrence.monthlyMode.sameDate')}
                indicatorPlacement="start"
              />
              <RadioCardItem
                flex={1}
                value="nth_weekday"
                label={
                  nthWeekdayLabel ??
                  t('pooling.booking.recurrence.monthlyMode.nthWeekday')
                }
                indicatorPlacement="start"
              />
            </HStack>
          </RadioCardRoot>
        </Field.Root>
      )}

      <Field.Root>
        <Field.Label>
          {t('pooling.booking.recurrence.endModeLabel')}
        </Field.Label>
        <RadioCardRoot
          value={config.endMode}
          onValueChange={(e) =>
            onChange({
              ...config,
              endMode: e.value as RecurrenceConfig['endMode'],
            })
          }
          w="full"
        >
          <HStack align="stretch" gap={2} w="full" flexWrap="wrap">
            <RadioCardItem
              flex={1}
              value="count"
              label={t('pooling.booking.recurrence.occurrenceCount')}
              indicatorPlacement="start"
              addon={
                <NumberInputRoot
                  min={1}
                  max={365}
                  value={String(config.occurrenceCount)}
                  onValueChange={(e) =>
                    onChange({
                      ...config,
                      occurrenceCount: Math.max(1, Number(e.value) || 1),
                    })
                  }
                  size="sm"
                  w="full"
                  onClick={(e) => e.stopPropagation()}
                >
                  <NumberInputField />
                </NumberInputRoot>
              }
            />
            <RadioCardItem
              flex={1}
              value="until"
              label={t('pooling.booking.recurrence.until')}
              indicatorPlacement="start"
              addon={
                config.intervalUnit === 'month' ? (
                  <RecurrenceDatePicker
                    pickerKey={`until-month-${startDate ?? ''}`}
                    locale={i18n.language}
                    weekStartsOn={weekStartsOn}
                    value={untilAsDateValue}
                    defaultFocusedValue={toDateValue(startDate)}
                    min={toDateValue(startDate)}
                    monthOnly
                    onValueChange={(details) => {
                      const d = details.value[0]
                      if (!d) {
                        onChange({ ...config, until: null })
                        return
                      }
                      // Use last day of the month so the selected month is fully included.
                      const lastDay = new Date(d.year, d.month, 0).getDate()
                      onChange({
                        ...config,
                        until: `${d.year}-${String(d.month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`,
                      })
                    }}
                    format={(date) =>
                      new Intl.DateTimeFormat(i18n.language, {
                        month: 'long',
                        year: 'numeric',
                      }).format(new Date(date.year, date.month - 1, 1))
                    }
                  />
                ) : (
                  <RecurrenceDatePicker
                    pickerKey={`until-week-${startDate ?? ''}`}
                    locale={i18n.language}
                    weekStartsOn={weekStartsOn}
                    value={untilAsDateValue}
                    defaultFocusedValue={toDateValue(startDate)}
                    min={toDateValue(startDate)}
                    onValueChange={(details) => {
                      const d = details.value[0]
                      onChange({
                        ...config,
                        until: d
                          ? `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`
                          : null,
                      })
                    }}
                    contentCss={
                      config.intervalUnit === 'week'
                        ? weekRowHoverCss
                        : undefined
                    }
                  />
                )
              }
            />
          </HStack>
        </RadioCardRoot>
      </Field.Root>
    </VStack>
  )
}
