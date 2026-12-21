import { Badge, BadgeProps } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { IconType } from 'react-icons'
import {
  LuArchive,
  LuArrowLeftRight,
  LuBan,
  LuCalculator,
  LuCircleCheck,
  LuCircleX,
  LuHourglass,
  LuUndo2,
} from 'react-icons/lu'

import { bookingStatusPalette } from '@/utils/booking/bookingStatus'

// Each status gets its own icon so it stays readable without relying on color.
const STATUS_ICONS: Record<string, IconType> = {
  estimating: LuCalculator,
  pending: LuHourglass,
  counter_proposal: LuArrowLeftRight,
  confirmed: LuCircleCheck,
  returned: LuUndo2,
  closed: LuArchive,
  canceled: LuCircleX,
  rejected: LuBan,
}

type BookingStatusBadgeProps = Omit<BadgeProps, 'children'> & {
  status: string
}

export const BookingStatusBadge = ({
  status,
  ...badgeProps
}: BookingStatusBadgeProps) => {
  const { t } = useTranslation()
  const Icon = STATUS_ICONS[status]

  return (
    <Badge
      colorPalette={bookingStatusPalette(status)}
      variant="subtle"
      borderRadius="full"
      gap={1}
      {...badgeProps}
    >
      {Icon ? <Icon aria-hidden /> : null}
      {t('pooling.booking.status', { context: status })}
    </Badge>
  )
}
