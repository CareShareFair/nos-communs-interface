import { BookingContractTemplateSource } from '@/graphql/api/generated'

import type { BookingForDocuments } from '../types'

/**
 * What the documents tab still waits for on an external document, before the usual contract
 * panel can take over: the community's file, then where the remaining sides sign.
 */
export type ExternalDocumentPhase = 'awaitingUpload' | 'zonesPending'

/** Where the upload dialog opens: on the file, or straight on the zones of the uploaded one. */
export type ExternalDocumentDialogStep = 'upload' | 'zones'

export type ExternalDocumentState = {
  phase: ExternalDocumentPhase | null
  /** The owner may upload the missing file. */
  canUpload: boolean
  /** The owner may upload another file in place of the current one. */
  canReplace: boolean
  /** The owner would replace it, but the provider sealed it: shown, not offered. */
  replaceLocked: boolean
  /** The owner may place (or place again) the zones of the remaining signers. */
  canReplaceZones: boolean
  /** The booking terms moved on since the file was uploaded. */
  termsChanged: boolean
}

type ExternalBooking = Pick<BookingForDocuments, 'status' | 'contract'>
type Contract = BookingForDocuments['contract']

/** An upload "later" may come after the material was returned; mirrors the back. */
const UPLOADABLE_STATUSES = ['confirmed', 'returned']

export const isUploadableStatus = (status: string | null | undefined) =>
  UPLOADABLE_STATUSES.includes(status ?? '')

const isExternal = (contract: Contract) =>
  contract?.documentSource === BookingContractTemplateSource.External

const hasFile = (contract: Contract) =>
  isExternal(contract) && !!contract?.pdfDocument

const isPreSignedByBoth = (contract: Contract) =>
  !!contract?.ownerAlreadySigned && !!contract?.borrowerAlreadySigned

/**
 * Sealed by the provider: replacing it would orphan a certified PDF. Every side having signed
 * there is enough, before the certified copy arrives (mirrors the API's guard).
 */
const isSealed = (contract: Contract) =>
  !!contract?.sentForSignature &&
  (!!contract?.signedPdfDocument ||
    (!!contract?.ownerSignedAt && !!contract?.borrowerSignedAt))

const awaitsZones = (contract: Contract) =>
  hasFile(contract) &&
  !contract?.isReport &&
  !contract?.sentForSignature &&
  !isPreSignedByBoth(contract)

/**
 * Keyed on the contract, not on the booking status: a file still missing at closing time
 * stays visible as such. An accessory child booking has no contract, hence no phase.
 */
export function deriveExternalPhase(
  booking: ExternalBooking,
  flagOn: boolean
): ExternalDocumentPhase | null {
  if (!flagOn) return null
  const { contract } = booking
  if (contract?.generationStatus === 'awaiting_upload') return 'awaitingUpload'
  if (awaitsZones(contract)) return 'zonesPending'
  return null
}

export function deriveExternalDocumentState(
  booking: ExternalBooking,
  isOwner: boolean,
  flagOn: boolean
): ExternalDocumentState {
  const phase = deriveExternalPhase(booking, flagOn)
  const { contract } = booking
  const ownerMayAct = flagOn && isOwner && isUploadableStatus(booking.status)

  return {
    phase,
    canUpload: ownerMayAct && phase === 'awaitingUpload',
    canReplace: ownerMayAct && hasFile(contract) && !isSealed(contract),
    replaceLocked: ownerMayAct && hasFile(contract) && isSealed(contract),
    canReplaceZones: ownerMayAct && awaitsZones(contract),
    termsChanged: flagOn && hasFile(contract) && !!contract?.termsChangedAt,
  }
}
