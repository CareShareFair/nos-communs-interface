import { useMemo } from 'react'

import {
  BookingDocumentKind,
  BookingDocumentMode,
} from '@/graphql/api/generated'

import {
  bookingDocumentModeToKind,
  getMainOwnershipCircleBookingDocumentMode,
  ownerMayOverrideBookingDocumentKind,
} from '../bookingDocumentNetworkPolicy'

export interface BookingDocumentPolicy {
  /** True when the owner may pick contract vs report themselves. */
  mayOverride: boolean
  /** Kind implied by the owner community policy, used as display fallback. */
  policyDerivedKind: BookingDocumentKind
  /** Non-null when the policy imposes a kind the owner cannot override. */
  forcedKind: BookingDocumentKind | null
}

/**
 * Resolves what the owner community network policy allows for the booking
 * document kind (contract vs report) of a material.
 */
export const useBookingDocumentPolicy = (
  mainOwnershipCircle?: {
    bookingDocumentMode?: BookingDocumentMode | null
  } | null
): BookingDocumentPolicy => {
  const mode = getMainOwnershipCircleBookingDocumentMode(mainOwnershipCircle)

  return useMemo(() => {
    const mayOverride = ownerMayOverrideBookingDocumentKind(mode)

    return {
      mayOverride,
      policyDerivedKind: bookingDocumentModeToKind(mode),
      forcedKind: mayOverride
        ? null
        : mode === BookingDocumentMode.ReportRequired
          ? BookingDocumentKind.Report
          : BookingDocumentKind.Contract,
    }
  }, [mode])
}
