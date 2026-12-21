import { BookingContractTemplateSource } from '@/graphql/api/generated'

import type { BookingForDocuments } from './types'

export type BookingDocumentsDerived = {
  contract: BookingForDocuments['contract']
  generationStatus: string | null | undefined
  contractOriginalUrl: string | null
  contractSignedUrl: string | null
  signingUrl: string | null
  signatureProvider: string | null | undefined
  fullySigned: boolean
  isReportOnly: boolean
  /** The community uploads this document instead of Communo generating it. */
  isExternal: boolean
  borrowerInsuranceUrl: string | null
  borrowerInsuranceName: string | null
  hasSignatures: boolean
  wasSent: boolean
  showDocumentsSection: boolean
  hasContractAction: boolean
  /** What the document calls itself ("Convention", "Contrat"…), or null when unknown. */
  term: string | null
  /** Every owner-side signatory, in seat order (one entry for a single signatory). */
  ownerNames: string[]
}

export function deriveBookingDocumentsState(
  booking: BookingForDocuments,
  isOwner: boolean
): BookingDocumentsDerived {
  const contract = booking.contract
  const generationStatus = contract?.generationStatus
  const isExternal =
    contract?.documentSource === BookingContractTemplateSource.External
  const contractOriginalUrl = contract?.pdfDocument?.contentUrl ?? null
  // An external document signed on paper by both sides has no provider envelope: its signed
  // copy is the archived file, and contractSignedUrl stays null.
  const contractSignedUrl = isExternal
    ? (contract?.signedPdfDocument?.contentUrl ??
      booking.contractSignedUrl ??
      null)
    : (booking.contractSignedUrl ??
      contract?.signedPdfDocument?.contentUrl ??
      null)
  const signingUrl = contract?.signingUrl ?? null
  const signatureProvider = contract?.signatureProvider ?? null
  const fullySigned = !!contract?.ownerSignedAt && !!contract?.borrowerSignedAt
  const hasSignatures =
    !!contract?.ownerSignedAt || !!contract?.borrowerSignedAt
  const wasSent = !!contract?.signatureProvider

  // The kind of an uploaded file is frozen at upload; the live status may have moved on since.
  const isReportOnly =
    isExternal && contract?.pdfDocument
      ? contract.isReport
      : booking.contractSignatureStatus === 'NotRequired'
  const term = contract?.documentTerm ?? booking.effectiveDocumentTerm ?? null
  const ownerNames = (
    (contract?.ownerSignatoryNames ?? []) as unknown[]
  ).filter((name): name is string => typeof name === 'string' && name !== '')
  if (ownerNames.length === 0 && contract?.ownerSignatoryName)
    ownerNames.push(contract.ownerSignatoryName)
  const isCircleApplicant = booking.circle !== null
  const borrowerInsuranceUrl = isCircleApplicant
    ? (booking.circle?.insuranceCertificateDocument?.contentUrl ?? null)
    : (booking.user?.insuranceCertificateDocument?.contentUrl ?? null)
  const borrowerInsuranceName = isCircleApplicant
    ? (booking.circle?.insuranceCertificateDocument?.originalName ?? null)
    : (booking.user?.insuranceCertificateDocument?.originalName ?? null)
  const showDocumentsSection =
    borrowerInsuranceUrl !== null ||
    booking.status === 'confirmed' ||
    booking.status === 'returned' ||
    booking.status === 'closed'

  // A missing external file never reaches the contract panel (the tab shows "no PDF" instead);
  // an external document is sent along with its zones, never from the generic send button.
  const hasContractAction =
    generationStatus !== 'awaiting_upload' &&
    (!!contractOriginalUrl ||
      (!isReportOnly && !signatureProvider && isOwner && !isExternal) ||
      (!isReportOnly && !!signingUrl && !fullySigned) ||
      (!isReportOnly && !!contractSignedUrl && fullySigned))

  return {
    contract,
    generationStatus,
    contractOriginalUrl,
    contractSignedUrl,
    signingUrl,
    signatureProvider,
    fullySigned,
    isReportOnly,
    isExternal,
    borrowerInsuranceUrl,
    borrowerInsuranceName,
    hasSignatures,
    wasSent,
    showDocumentsSection,
    hasContractAction,
    term,
    ownerNames,
  }
}
