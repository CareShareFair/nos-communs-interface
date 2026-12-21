/** Matches backend AccessDeniedHttpException message for missing / invalid borrower RC. */
export const BOOKING_REQUIRES_VALID_INSURANCE_TOKEN =
  'BOOKING_REQUIRES_VALID_INSURANCE'

export function messageIsBookingInsuranceRequired(
  message: string | undefined
): boolean {
  return Boolean(message?.includes(BOOKING_REQUIRES_VALID_INSURANCE_TOKEN))
}
