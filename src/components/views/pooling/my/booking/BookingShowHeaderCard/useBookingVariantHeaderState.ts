import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import {
  bookingVariantLines,
  hasVariantConflict,
} from '@/components/views/pooling/show/variants/materialVariantsUtils'

import { variantBlockedActions } from './bookingHeaderUtils'

/**
 * Variant lines as the header shows them: their count for the key facts, the
 * lines the counter-proposal banner lists and the accept actions the back
 * refuses while a combination exceeds what is free (COM-247). The borrower
 * only learns that a line is short, never who holds the units.
 */
export function useBookingVariantHeaderState({
  variantLines: connection,
  status,
  isOwner,
  isBorrower,
}: {
  variantLines?: Parameters<typeof bookingVariantLines>[0]
  status: string
  isOwner: boolean
  isBorrower: boolean
}) {
  const { t } = useTranslation()
  const lines = useMemo(() => bookingVariantLines(connection), [connection])

  const blocked = useMemo(
    () =>
      variantBlockedActions({
        isOwner,
        isBorrower,
        status,
        hasConflict: hasVariantConflict(lines),
      }),
    [isOwner, isBorrower, status, lines]
  )

  const blockedActions = useMemo(
    () =>
      blocked.map(({ action, reasonKey }) => ({
        action,
        reason: t(reasonKey),
      })),
    [blocked, t]
  )

  const bannerLines = useMemo(
    () =>
      lines.map((line) => ({
        label: line.label || line.labels.join(' · '),
        quantity: line.quantity,
      })),
    [lines]
  )

  return {
    variantCount: lines.length,
    blockedActions,
    bannerLines,
    borrowerAcceptBlocked: blocked.some(({ action }) => action === 'accept'),
  }
}
