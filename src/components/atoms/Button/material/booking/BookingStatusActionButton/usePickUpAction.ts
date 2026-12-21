import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { useApolloClient, useMutation } from '@apollo/client/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { refetchActiveApolloQueries } from '@/apollo/refetchActiveQueries'
import {
  PickUpMaterialBookingDocument,
  PickUpMaterialBookingOccurrenceDocument,
} from '@/graphql/api/generated'

import { PICK_UP_ACTION, pickUpChecklist } from './bookingStatusActionUtils'
import type { BookingStatusActionButtonBooking } from './types'
import { useBookingActionFeedback } from './useBookingActionFeedback'

/** The API's refusals of a handover, each with its own explanation. */
const PICK_UP_ERRORS = [
  'BOOKING_PICK_UP_NOT_CONFIRMED',
  'BOOKING_ALREADY_PICKED_UP',
  'BOOKING_PICK_UP_TOO_EARLY',
  'BOOKING_PICK_UP_CHECKLIST_INCOMPLETE',
  // Nos Communs (15 décembre 2026) : contrat obligatoire pas encore signé par les deux.
  'BOOKING_CONTRACT_NOT_SIGNED',
]

/**
 * Records the handover of the material: straight away, or through the pickup checklist when the
 * booking has one.
 */
export function usePickUpAction(id: string) {
  const { t } = useTranslation()
  const client = useApolloClient()
  const feedback = useBookingActionFeedback(id)
  const [pickUp] = useMutation(PickUpMaterialBookingDocument, {
    update() {
      refetchActiveApolloQueries(client)
    },
  })
  const [pickUpOccurrence] = useMutation(
    PickUpMaterialBookingOccurrenceDocument,
    {
      update() {
        refetchActiveApolloQueries(client)
      },
    }
  )
  const [dialogOpen, setDialogOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const record = async (booking: BookingStatusActionButtonBooking) => {
    feedback.started(PICK_UP_ACTION, booking)
    try {
      const occurrenceId = booking.currentOccurrence?.id
      if (occurrenceId) {
        const result = await pickUpOccurrence({
          variables: { id: occurrenceId },
        })
        const picked =
          result.data?.pickUpMaterialBookingOccurrence
            ?.materialBookingOccurrence
        if (!picked) {
          feedback.failed(PICK_UP_ACTION, booking)
          return
        }
        setDialogOpen(false)
        feedback.succeeded(PICK_UP_ACTION, booking, {
          newStatus: booking.status,
          celebrate: true,
        })
        return
      }
      const result = await pickUp({ variables: { id } })
      const picked = result.data?.pickUpMaterialBooking?.materialBooking
      if (!picked) {
        feedback.failed(PICK_UP_ACTION, booking)
        return
      }
      setDialogOpen(false)
      feedback.succeeded(PICK_UP_ACTION, booking, {
        newStatus: picked.status,
        celebrate: true,
      })
    } catch (error: unknown) {
      const code = CombinedGraphQLErrors.is(error)
        ? error.errors[0]?.message
        : undefined
      feedback.failed(
        PICK_UP_ACTION,
        booking,
        code && PICK_UP_ERRORS.includes(code)
          ? t(`toasts:pooling.booking.pickUp.errors.${code}`)
          : undefined
      )
    }
  }

  return {
    dialogOpen,
    setDialogOpen,
    submitting,
    /** First step, from the button: the checklist when there is one, else the handover. */
    start: async (booking: BookingStatusActionButtonBooking) => {
      if (pickUpChecklist(booking).length > 0) {
        setDialogOpen(true)
        return
      }
      await record(booking)
    },
    /** From the checklist dialog. */
    confirm: async (booking: BookingStatusActionButtonBooking) => {
      setSubmitting(true)
      try {
        await record(booking)
      } finally {
        setSubmitting(false)
      }
    },
  }
}
