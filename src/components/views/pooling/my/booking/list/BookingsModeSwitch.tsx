import { Box, HStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuCalendarDays, LuCalendarRange, LuList } from 'react-icons/lu'

import { BOOKINGS_MODES, type BookingsMode } from './bookingsMode'

type Props = {
  mode: BookingsMode
  onChange: (mode: BookingsMode) => void
}

const ICONS = {
  list: LuList,
  planning: LuCalendarRange,
  calendar: LuCalendarDays,
} as const

/** The bookings as a list, a planning per material or a month calendar. */
export const BookingsModeSwitch = ({ mode, onChange }: Props) => {
  const { t } = useTranslation()

  return (
    <HStack
      gap={0}
      borderWidth="1px"
      borderColor="border.emphasized"
      borderRadius="full"
      p={0.5}
      role="group"
      aria-label={t('pooling.booking.listView.mode.label')}
    >
      {BOOKINGS_MODES.map((key) => {
        const Icon = ICONS[key]
        return (
          <Box
            as="button"
            key={key}
            onClick={() => onChange(key)}
            aria-pressed={mode === key}
            display="inline-flex"
            alignItems="center"
            gap={1.5}
            px={3}
            py={1}
            borderRadius="full"
            fontSize="sm"
            bg={mode === key ? 'brand.400' : 'transparent'}
            color={mode === key ? 'gray.900' : 'fg'}
            _focusVisible={{ outline: '2px solid', outlineColor: 'brand.400' }}
          >
            <Icon aria-hidden />
            {t(`pooling.booking.listView.mode.${key}`)}
          </Box>
        )
      })}
    </HStack>
  )
}
