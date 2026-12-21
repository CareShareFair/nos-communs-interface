import { Box, DatePicker, useDatePickerContext } from '@chakra-ui/react'

type Props = {
  /** Months after the first one shown (the second table of two side by side is `1`). */
  offset?: number
  /**
   * Leave out the days of the months before and after: side by side, they would show twice
   * (the period with them) and share the id the keyboard focus is moved with.
   */
  ownMonthOnly: boolean
}

/** The days of one month of the calendar, as Chakra's `DatePicker.DayTable`. */
export const CalendarDayTable = ({ offset = 0, ownMonthOnly }: Props) => {
  const ctx = useDatePickerContext()
  const shifted = offset ? ctx.getOffset({ months: offset }) : undefined
  const weeks = shifted?.weeks ?? ctx.weeks
  const month = (shifted?.visibleRange ?? ctx.visibleRange).start.month

  return (
    <DatePicker.Table>
      <DatePicker.TableHead>
        <DatePicker.TableRow>
          {ctx.weekDays.map((weekDay) => (
            <DatePicker.TableHeader key={weekDay.long}>
              {weekDay.narrow}
            </DatePicker.TableHeader>
          ))}
        </DatePicker.TableRow>
      </DatePicker.TableHead>
      <DatePicker.TableBody>
        {weeks.map((week) => (
          <DatePicker.TableRow key={week[0].toString()}>
            {week.map((day) =>
              ownMonthOnly && day.month !== month ? (
                <Box as="td" key={day.toString()} />
              ) : (
                <DatePicker.TableCell
                  key={day.toString()}
                  value={day}
                  visibleRange={shifted?.visibleRange}
                >
                  <DatePicker.TableCellTrigger>
                    {day.day}
                  </DatePicker.TableCellTrigger>
                </DatePicker.TableCell>
              )
            )}
          </DatePicker.TableRow>
        ))}
      </DatePicker.TableBody>
    </DatePicker.Table>
  )
}
