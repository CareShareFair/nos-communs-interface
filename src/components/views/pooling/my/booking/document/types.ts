import type { LabelBooking } from '@/domain/labels/bookingLabelSpecUtils'
import type { MyBookingQuery } from '@/graphql/api/generated'

export type BookingForDocuments = NonNullable<MyBookingQuery['materialBooking']>

export type BookingDocumentsSectionProps = {
  booking: BookingForDocuments
  isOwner: boolean
  bookingIri: string
  bgCard: string
  iframeBg: string
  /** Base booking fields feeding the printable QR label row. */
  labelBooking: LabelBooking
  counterpartName: string
  locale: string
}
