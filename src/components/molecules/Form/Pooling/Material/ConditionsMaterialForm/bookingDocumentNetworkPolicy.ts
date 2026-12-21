import {
  BookingDocumentKind,
  BookingDocumentMode,
} from '@/graphql/api/generated'

export function bookingDocumentModeToKind(
  mode?: BookingDocumentMode | null
): BookingDocumentKind {
  if (
    mode === BookingDocumentMode.ReportDefault ||
    mode === BookingDocumentMode.ReportRequired
  ) {
    return BookingDocumentKind.Report
  }
  return BookingDocumentKind.Contract
}

export function getMainOwnershipCircleBookingDocumentMode(
  mainOwnershipCircle?: {
    bookingDocumentMode?: BookingDocumentMode | null
  } | null
): BookingDocumentMode | null {
  return mainOwnershipCircle?.bookingDocumentMode ?? null
}

export function ownerMayOverrideBookingDocumentKind(
  mode: BookingDocumentMode | null
): boolean {
  return (
    mode === null ||
    mode === BookingDocumentMode.ContractDefault ||
    mode === BookingDocumentMode.ReportDefault
  )
}
