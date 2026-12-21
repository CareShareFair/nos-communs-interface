import { useMemo } from 'react'

import {
  ContractSignatureStatus,
  type MyBookingChecklistsTabQuery,
  type MyBookingDocumentsPriceTabQuery,
} from '@/graphql/api/generated'

type ChecklistsBooking = NonNullable<
  MyBookingChecklistsTabQuery['materialBooking']
>
type DocumentsBooking = NonNullable<
  MyBookingDocumentsPriceTabQuery['materialBooking']
>

type BookingShowTabBadges = {
  checklistsBadge: number | null
  documentsBadge: number | null
}

export function useBookingShowTabBadges(
  checklistsBooking: ChecklistsBooking | null | undefined,
  documentsBooking: DocumentsBooking | null | undefined
): BookingShowTabBadges {
  const checklistsBadge = useMemo(() => {
    if (!checklistsBooking?.returnChecklistItems?.edges) return null
    const items = checklistsBooking.returnChecklistItems.edges
      .map((e) => e?.node)
      .filter(Boolean)
    const remainingRequired = items.filter(
      (item) =>
        item!.required && !item!.validatedByOwner && !item!.checkedByBorrower
    ).length
    return remainingRequired > 0 ? remainingRequired : null
  }, [checklistsBooking])

  const documentsBadge = useMemo(() => {
    if (!documentsBooking?.contract) return null
    const contract = documentsBooking.contract
    const needsAttention =
      contract.generationStatus === 'pending' ||
      (documentsBooking.contractSignatureStatus !== null &&
        documentsBooking.contractSignatureStatus !==
          ContractSignatureStatus.FullySigned &&
        documentsBooking.contractSignatureStatus !== undefined)
    return needsAttention ? 1 : null
  }, [documentsBooking])

  return { checklistsBadge, documentsBadge }
}
