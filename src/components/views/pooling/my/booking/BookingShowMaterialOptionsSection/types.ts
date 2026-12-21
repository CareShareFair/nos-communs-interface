import type { MyBookingQuery } from '@/graphql/api/generated'

export type BookingOptionsPersistRegistration = {
  isDirty: boolean
  isSaving: boolean
  save: () => Promise<boolean>
}

export type BookingShowMaterialOptionsSectionProps = {
  booking: NonNullable<MyBookingQuery['materialBooking']>
  bookingIri: string
  canEditOptionQuantities: boolean
  /** When true, shows consumable projected-stock alerts above the option list (owner / lender view). */
  isMaterialOwner?: boolean
  /** Owner quantity stepper before save: min/max per option follow this count (booking flow parity). */
  requestedUnitCountForCaps?: number
  /** Registration for a shared Save action (e.g. quantity + options). */
  onPersistRegistration?: (
    registration: BookingOptionsPersistRegistration | null
  ) => void
}
