import { toast } from 'react-toastify'

import type { BookingTable__MaterialBookingFragment } from '@/graphql/api/generated'

import { BatchSuccessStack } from './BatchSuccessStack'

type Params = {
  cards: BookingTable__MaterialBookingFragment[]
  bookingsPath: string
  borrowerName: string | null
}

/**
 * The toast of the requests a batch sent (COM-281): the pile of their cards, with confetti, as
 * the single request's success toast shows its card ({@link showBookingSuccessToast}). Same
 * frame as that toast — no padding nor background of its own, the card is the toast — so the
 * two look alike, bottom-right on desktop and above the navigation on phones.
 */
export const showBatchSuccessToast = ({
  cards,
  bookingsPath,
  borrowerName,
}: Params): void => {
  if (cards.length === 0) {
    return
  }
  toast(
    ({ closeToast }) => (
      <BatchSuccessStack
        cards={cards}
        bookingsPath={bookingsPath}
        borrowerName={borrowerName}
        onNavigate={() => closeToast()}
      />
    ),
    {
      // Long enough to lay the pile out and read it; hovering pauses it anyway.
      autoClose: 15_000,
      closeOnClick: false,
      draggable: true,
      className: 'booking-success-toast',
      style: {
        padding: 0,
        marginBottom: 12,
        background: 'transparent',
        boxShadow: 'none',
        width: 'min(100vw - 32px, 420px)',
      },
    }
  )
}
