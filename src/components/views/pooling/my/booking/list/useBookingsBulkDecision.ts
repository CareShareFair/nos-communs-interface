import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { useApolloClient, useMutation } from '@apollo/client/react'
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { returnDialogContent } from '@/components/atoms/Button/material/booking/BookingStatusActionButton/bookingStatusActionUtils'
import {
  ChangeStatusDocument,
  MaterialBookingDocument,
} from '@/graphql/api/generated'
import { useTracking } from '@/hooks/useTracking'

import type { BulkTransition } from './bookingBulkTransitions'
import type { MyBookingRow } from './types'

export type BulkDecision = BulkTransition

/**
 * Applies one transition (accept, refuse, confirm the return, close) to the selected bookings,
 * one after the other. The ones the API refuses (a variant or a unit no longer available) are
 * told apart in the summary rather than failing the whole batch, and so are the returns that
 * need their checklist or their consumables counted: those are confirmed one by one. No confetti
 * nor document prompt here: those belong to a single booking.
 */
export function useBookingsBulkDecision(onDone: () => void) {
  const { t } = useTranslation()
  const client = useApolloClient()
  const { captureEvent } = useTracking()
  const [changeStatus] = useMutation(ChangeStatusDocument)
  const [running, setRunning] = useState<BulkDecision | null>(null)

  /** A return that asks for a checklist or a count of consumables cannot be confirmed blind. */
  const needsItsOwnDialog = useCallback(
    async (id: string) => {
      const { data } = await client.query({
        query: MaterialBookingDocument,
        variables: { id },
        fetchPolicy: 'network-only',
      })
      const { checklistItems, consumableLines } = returnDialogContent(
        data?.materialBooking
      )
      return checklistItems.length > 0 || consumableLines.length > 0
    },
    [client]
  )

  const decide = useCallback(
    async (decision: BulkDecision, bookings: MyBookingRow[]) => {
      setRunning(decision)
      let done = 0
      const refused: string[] = []
      const oneByOne: string[] = []
      try {
        for (const booking of bookings) {
          try {
            if (
              decision === 'return' &&
              (await needsItsOwnDialog(booking.id))
            ) {
              oneByOne.push(booking.material?.name ?? booking.id)
              continue
            }
            const result = await changeStatus({
              variables: { id: booking.id, transition: decision },
            })
            if (result.data?.changeStatusMaterialBooking?.materialBooking) {
              done += 1
            } else {
              refused.push(booking.material?.name ?? booking.id)
            }
          } catch (error: unknown) {
            if (!CombinedGraphQLErrors.is(error)) throw error
            refused.push(booking.material?.name ?? booking.id)
          }
        }
      } catch {
        toast.error(t('toasts:pooling.booking.bulk.decision.error'))
      } finally {
        setRunning(null)
      }

      captureEvent(`booking_bulk_${decision}`, {
        count: bookings.length,
        done,
        refused: refused.length,
        oneByOne: oneByOne.length,
      })
      if (done > 0) {
        toast.success(
          t(`toasts:pooling.booking.bulk.decision.${decision}`, { count: done })
        )
      }
      if (refused.length > 0) {
        toast.warning(
          t('toasts:pooling.booking.bulk.decision.refused', {
            count: refused.length,
            names: refused.join(', '),
          })
        )
      }
      if (oneByOne.length > 0) {
        toast.warning(
          t('toasts:pooling.booking.bulk.decision.oneByOne', {
            count: oneByOne.length,
            names: oneByOne.join(', '),
          })
        )
      }
      client.cache.evict({ id: 'ROOT_QUERY', fieldName: 'materialBookings' })
      client.cache.gc()
      onDone()
    },
    [changeStatus, captureEvent, client, needsItsOwnDialog, onDone, t]
  )

  return { decide, running }
}
