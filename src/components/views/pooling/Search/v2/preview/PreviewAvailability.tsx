import { Box, Flex, Text } from '@chakra-ui/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { SmartCalendar } from '@/components/molecules/Booking/SmartCalendar'
import { useWeekStartDay } from '@/hooks/useWeekStartDay'

import { dayAvailability, type PreviewMaterial } from './previewUtils'

const noop = () => undefined

const todayKey = () => {
  const today = new Date()
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`
}

type Props = {
  material: PreviewMaterial
  stock: number
  quantity: number
  /** Dates of the search: marked on the calendar, which opens on their month. */
  from?: string | null
  to?: string | null
}

/**
 * Read-only month of availability (`SmartCalendar` with `readOnly`): a day reads as available
 * when the chosen quantity is free that day, and the searched dates are marked. Picking dates
 * is the material page's job.
 */
export const PreviewAvailability = ({
  material,
  stock,
  quantity,
  from = null,
  to = null,
}: Props) => {
  const { t, i18n } = useTranslation()
  const weekStartsOn = useWeekStartDay()
  const availability = useMemo(
    () =>
      dayAvailability(
        (material.bookings?.edges ?? []).map((edge) => edge?.node),
        stock
      ),
    [material.bookings, stock]
  )
  // Without unit management a single booking takes the whole material: plain booked days.
  const bookedDays = useMemo(
    () =>
      Array.from(availability)
        .filter(([, day]) => day.available <= 0)
        .map(([key]) => {
          const [year, month, day] = key.split('-').map(Number)
          return new Date(year, month - 1, day)
        }),
    [availability]
  )
  const today = todayKey()

  return (
    // The legend beside a narrower month (wrapping under it, the month centred, on the
    // narrowest phones): the open group keeps the panel within the window, a phone's bottom
    // sheet included. The month box of `SmartCalendar` (calendar > stack > row > month) drops
    // its 280px minimum to fill this narrower box, and its month bar tightens. Read-only, its
    // days are no targets to tap: their smaller size costs nothing.
    <Flex
      gap={{ base: 2, sm: 3 }}
      wrap="wrap"
      align="flex-start"
      justify={{ base: 'center', sm: 'flex-start' }}
    >
      <Box
        w="14rem"
        css={{
          '& > div > div > div > div': { minWidth: 0, width: '100%' },
          '& > div > div > div > div > div:first-of-type': {
            paddingBlock: 'var(--chakra-spacing-1)',
          },
          // The blank cells after the month's last day (month box > day grids > the days'
          // grid): a month ending early drops its empty last week instead of a blank row.
          '& > div > div > div > div > div:last-of-type > div:last-of-type > div:not(:empty) ~ div:empty':
            { display: 'none' },
        }}
      >
        <SmartCalendar
          startDate={from}
          endDate={from ? (to ?? from) : null}
          readOnly
          monthsShown={1}
          onDatesChange={noop}
          locale={i18n.language}
          weekStartsOn={weekStartsOn}
          initialViewDate={from && from > today ? from : today}
          minViewDate={today}
          bookedDays={bookedDays}
          dayAvailability={
            material.instanceManagementEnabled ? availability : undefined
          }
          requestedQuantity={quantity}
          showSelectEndDateHelp={false}
        />
      </Box>
      <Text flex="1" minW="6rem" textStyle="xs" color="fg.muted">
        {t('pooling.search.v2.preview.availability.help')}
      </Text>
    </Flex>
  )
}
