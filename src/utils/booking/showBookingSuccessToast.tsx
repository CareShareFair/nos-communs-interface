import { Stack, Text } from '@chakra-ui/react'
import { toast } from 'react-toastify'

import { BookingSuccessToastContent } from '@/components/molecules/Toast/BookingSuccessToastContent'
import type { BookingTable__MaterialBookingFragment } from '@/graphql/api/generated'
import i18n from '@/translations'
export type BookingSuccessMessage = {
  title: string
  subtitle?: string
}

export type ShowBookingSuccessToastParams = {
  booking: BookingTable__MaterialBookingFragment
  message: BookingSuccessMessage
  datePeriodOverride?: string
  withConfetti?: boolean
}

/**
 * Bottom text toast + top card toast. Confetti fires when the card mounts
 * ({@link BookingSuccessToastContent}), only for this success flow.
 */
export function showBookingSuccessToast({
  booking,
  message,
  datePeriodOverride,
  withConfetti = true,
}: ShowBookingSuccessToastParams): void {
  const textToastId = toast.success(
    () => (
      <Stack gap={1}>
        <Text fontWeight="semibold">{message.title}</Text>
        {message.subtitle ? (
          <Text fontSize="sm" color="fg.muted" whiteSpace="pre-line">
            {message.subtitle}
          </Text>
        ) : null}
      </Stack>
    )
    // Nos Communs : durée par défaut des confirmations (3 s), voir src/nosCommuns/toastDurees.ts
  )

  const cardToastId = toast(
    () => (
      <BookingSuccessToastContent
        booking={booking}
        datePeriodOverride={datePeriodOverride}
        withConfetti={withConfetti}
        onCardNavigate={() => {
          toast.dismiss(textToastId)
          toast.dismiss(cardToastId)
        }}
      />
    ),
    {
      autoClose: 6_000,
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

export function buildBookingRequestSuccessSubtitle(
  mainOwnerName: string,
  gender?: string | null
): string {
  const g = (gender || '').toLowerCase()
  if (g === 'female' || g === 'f') {
    return i18n.t('pooling.show.booking.validate.success.body_female', {
      mainOwnerName,
    })
  }
  if (g === 'male' || g === 'm') {
    return i18n.t('pooling.show.booking.validate.success.body_male', {
      mainOwnerName,
    })
  }
  return i18n.t('pooling.show.booking.validate.success.body', { mainOwnerName })
}
