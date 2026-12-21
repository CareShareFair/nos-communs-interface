import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { useTracking } from '@/hooks/useTracking'
import { materialBookingToBookingCardFragment } from '@/utils/booking/materialBookingToBookingCardFragment'
import { showBookingSuccessToast } from '@/utils/booking/showBookingSuccessToast'
import { bookingSuccessConfettiPreset } from '@/utils/confetti/bookingSuccessConfettiPreset'
import { fireViewportConfettiNearToastStack } from '@/utils/confetti/viewportConfetti'

import { statusAfterBookingAction } from './bookingStatusActionUtils'
import type { BookingStatusActionButtonBooking } from './types'

type Booking = BookingStatusActionButtonBooking

/** What a status action tells the user and the analytics: started, done, failed. */
export function useBookingActionFeedback(id: string) {
  const { t } = useTranslation()
  const { captureEvent } = useTracking()

  const materialProps = (booking: Booking | null | undefined) => ({
    booking_id: id,
    material_id: booking?.material?.id,
    material_name: booking?.material?.name,
  })

  const actionLabel = (action: string) =>
    t('pooling.booking.action', { context: action }).toLowerCase()

  // Nos Communs : message court selon l'action (accord, refus, sinon « C'est noté »),
  // sans sous-titre (il répétait le libellé du bouton).
  const successTitle = (action: string) => {
    if (action === 'confirm' || action === 'accept') {
      return t('pooling.booking.updateStatus.toast_success_confirm')
    }
    if (action === 'reject') {
      return t('pooling.booking.updateStatus.toast_success_reject')
    }
    return t('pooling.booking.updateStatus.toast_success')
  }

  const celebrate = (
    booking: Booking | null | undefined,
    newStatus: string,
    action: string,
    withConfetti: boolean
  ) => {
    if (booking?.material) {
      showBookingSuccessToast({
        booking: materialBookingToBookingCardFragment(booking, newStatus),
        message: { title: successTitle(action) },
        withConfetti,
      })
      return
    }
    toast.success(successTitle(action))
    if (withConfetti) {
      queueMicrotask(() => {
        fireViewportConfettiNearToastStack(bookingSuccessConfettiPreset)
      })
    }
  }

  return {
    started(action: string, booking: Booking) {
      captureEvent(`booking_${action}_started`, {
        ...materialProps(booking),
        material_slug: booking.material?.slug,
        previous_status: booking.status,
        action,
      })
    },

    succeeded(
      action: string,
      booking: Booking,
      {
        newStatus,
        celebrate: withConfetti,
      }: { newStatus: string | undefined; celebrate: boolean }
    ) {
      captureEvent(`booking_${action}`, {
        ...materialProps(booking),
        material_slug: booking.material?.slug,
        previous_status: booking.status,
        new_status: newStatus,
        action,
      })
      celebrate(booking, statusAfterBookingAction(action), action, withConfetti)
    },

    /** A refused change: the guard's own message when there is one. */
    failed(
      action: string,
      booking: Booking | null | undefined,
      guardMessage?: string | null
    ) {
      captureEvent(`booking_${action}_error`, {
        ...materialProps(booking),
        action,
        error_message: guardMessage || 'Status change failed',
      })
      toast.error(
        guardMessage ||
          t('toasts:pooling.booking.updateStatus.error', {
            action: actionLabel(action),
          })
      )
    },

    /** The return dialog (checklist, consumables) completed the return itself. */
    returned(booking: Booking | null | undefined) {
      captureEvent('booking_return', {
        ...materialProps(booking),
        material_slug: booking?.material?.slug,
        previous_status: booking?.status,
        new_status: 'returned',
        action: 'return',
      })
      // As before: the card toast without confetti, or confetti with the plain toast.
      celebrate(booking, 'returned', 'return', !booking?.material)
    },
  }
}
