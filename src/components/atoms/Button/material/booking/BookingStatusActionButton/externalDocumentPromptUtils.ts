import { BookingContractTemplateSource } from '@/graphql/api/generated'

import type { BookingStatusActionButtonBooking } from './types'

type PromptBooking = Pick<
  BookingStatusActionButtonBooking,
  'documentSource' | 'contract'
>

/** What follows a status change: the upload dialog, a hint to the documents tab, or nothing. */
export type ExternalDocumentPrompt = 'upload' | 'documentsTab' | null

/**
 * Only the lender's `confirm` leads to the upload: `accept` is the borrower taking a counter
 * proposal, and the borrower never uploads. Read from the booking as it was before the
 * transition, since the contract row is created asynchronously afterwards.
 */
export function externalDocumentPromptAfter(
  action: string,
  booking: PromptBooking | null | undefined,
  flagOn: boolean
): ExternalDocumentPrompt {
  if (!flagOn || action !== 'confirm') return null
  if (booking?.documentSource !== BookingContractTemplateSource.External) {
    return null
  }
  const { contract } = booking
  if (!contract || contract.generationStatus === 'awaiting_upload') {
    return 'upload'
  }
  // A re-confirmation (after a counter proposal) keeps the uploaded file.
  return 'documentsTab'
}
