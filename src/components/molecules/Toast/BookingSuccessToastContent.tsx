import { Box } from '@chakra-ui/react'
import { motion } from 'framer-motion'

import { BookingCard } from '@/components/molecules/Cards/BookingCard/BookingCard'
import type { BookingTable__MaterialBookingFragment } from '@/graphql/api/generated'
import { useConfettiOnMount } from '@/utils/confetti/useConfettiOnMount'

type Props = {
  booking: BookingTable__MaterialBookingFragment
  onCardNavigate?: () => void
  datePeriodOverride?: string
  withConfetti?: boolean
}

/**
 * Success toast content: {@link BookingCard} + confetti on mount (only business success,
 * see {@link useConfettiOnMount}).
 */
export const BookingSuccessToastContent = ({
  booking,
  onCardNavigate,
  datePeriodOverride,
  withConfetti = true,
}: Props) => {
  useConfettiOnMount(withConfetti)

  return (
    <motion.div
      style={{ width: '100%' }}
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
    >
      <Box w="full">
        <BookingCard
          booking={booking}
          wholeCardLinksToBookingDetail
          onWholeCardLinkClick={onCardNavigate}
          datePeriodOverride={datePeriodOverride}
        />
      </Box>
    </motion.div>
  )
}
