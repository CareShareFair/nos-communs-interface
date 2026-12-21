import { useMutation } from '@apollo/client/react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import {
  type BookingVariantLine,
  bookingVariantLines,
  hasVariantConflict,
} from '@/components/views/pooling/show/variants/materialVariantsUtils'
import { UpdateRequestedQuantityMaterialBookingDocument } from '@/graphql/api/generated'

import { EDITABLE_STATUSES } from '../useBookingUnitsOptions'

/** Booking queries of the page that show the lines, their price or the status. */
const REFETCH_QUERIES = [
  'myBookingBase',
  'myBookingUnitsOptionsTab',
  'myBookingInstances',
  'materialBooking',
]

export type BookingVariantRow = BookingVariantLine & {
  /** Proposed quantity in adjust mode, the requested one otherwise. */
  proposed: number
  /** available - proposed; negative when short; null when availability is unknown. */
  remaining: number | null
  /** Requested units the period cannot cover. */
  shortfall: number
}

type Input = {
  booking: {
    id: string
    status: string
    variantLines?: Parameters<typeof bookingVariantLines>[0]
  }
  isOwner: boolean
}

const capOf = (line: BookingVariantLine) =>
  line.availableForPeriod ?? line.quantity

export function useBookingVariantAdjustment({ booking, isOwner }: Input) {
  const { t } = useTranslation()
  const [mode, setMode] = useState<'view' | 'adjust'>('view')
  const [proposed, setProposedState] = useState<Record<string, number>>({})

  const lines = useMemo(
    () => bookingVariantLines(booking.variantLines),
    [booking.variantLines]
  )

  const rows = useMemo(
    (): BookingVariantRow[] =>
      lines.map((line) => {
        const quantity =
          mode === 'adjust' ? (proposed[line.id] ?? 0) : line.quantity
        const available = line.availableForPeriod
        return {
          ...line,
          proposed: quantity,
          remaining: available === null ? null : available - quantity,
          shortfall:
            available === null ? 0 : Math.max(0, line.quantity - available),
        }
      }),
    [lines, mode, proposed]
  )

  const hasConflict = hasVariantConflict(lines)
  const canAdjust =
    isOwner && lines.length > 0 && EDITABLE_STATUSES.includes(booking.status)
  const proposedTotal = rows.reduce((sum, row) => sum + row.proposed, 0)
  const requestedTotal = lines.reduce((sum, line) => sum + line.quantity, 0)
  const canSend =
    mode === 'adjust' &&
    proposedTotal > 0 &&
    rows.every((row) => row.remaining === null || row.remaining >= 0)

  const axisNames = lines.find((line) => line.axisNames.length > 0)?.axisNames

  const startAdjust = useCallback(() => {
    setProposedState(
      Object.fromEntries(
        lines.map((line) => [line.id, Math.min(line.quantity, capOf(line))])
      )
    )
    setMode('adjust')
  }, [lines])

  const cancelAdjust = useCallback(() => setMode('view'), [])

  const setProposed = useCallback(
    (lineId: string, quantity: number) => {
      const line = lines.find((l) => l.id === lineId)
      if (!line) return
      const next = Math.max(
        0,
        Math.min(capOf(line), Math.round(Number.isNaN(quantity) ? 0 : quantity))
      )
      setProposedState((prev) => ({ ...prev, [lineId]: next }))
    },
    [lines]
  )

  const [updateRequestedQuantity, { loading: sending }] = useMutation(
    UpdateRequestedQuantityMaterialBookingDocument
  )

  const send = useCallback(async () => {
    if (!canSend) return
    // Lines brought down to 0 are dropped from the booking.
    const variantLines = rows
      .filter((row) => row.proposed > 0)
      .map((row) => ({ valueIds: row.valueIds, quantity: row.proposed }))
    try {
      const result = await updateRequestedQuantity({
        variables: {
          input: {
            id: booking.id,
            requestedQuantity: proposedTotal,
            variantLines,
          },
        },
        refetchQueries: REFETCH_QUERIES,
        awaitRefetchQueries: true,
      })
      if (
        result.data?.updateRequestedQuantityMaterialBooking?.materialBooking
      ) {
        toast.success(t('toasts:pooling.booking.variantAdjustment.sent'))
        setMode('view')
        return
      }
      toast.error(t('toasts:pooling.booking.updateQuantity.error'))
    } catch {
      toast.error(t('toasts:pooling.booking.updateQuantity.error'))
    }
  }, [canSend, rows, updateRequestedQuantity, booking.id, proposedTotal, t])

  return {
    mode,
    proposed,
    rows,
    axisNames: axisNames ?? [],
    hasConflict,
    canAdjust,
    canSend,
    requestedTotal,
    proposedTotal,
    sending,
    startAdjust,
    cancelAdjust,
    setProposed,
    send,
  }
}
