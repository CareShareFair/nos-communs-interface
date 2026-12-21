import type {
  BookingTable__MaterialBookingFragment,
  MaterialBookingQuery,
} from '@/graphql/api/generated'

type MaterialBookingNode = NonNullable<MaterialBookingQuery['materialBooking']>

/**
 * Adapts the materialBooking query payload to the shape expected by {@link BookingCard}.
 */
export function materialBookingToBookingCardFragment(
  booking: MaterialBookingNode,
  statusOverride: string
): BookingTable__MaterialBookingFragment {
  const m = booking.material
  return {
    __typename: 'MaterialBooking',
    id: booking.id,
    slug: booking.slug,
    status: statusOverride,
    requestedQuantity: booking.requestedQuantity,
    startDate: booking.startDate,
    endDate: booking.endDate,
    price: booking.price,
    user: booking.user,
    circle: booking.circle ?? undefined,
    periods: booking.periods,
    material: m
      ? {
          __typename: 'Material',
          id: m.id,
          name: m.name,
          slug: m.slug,
          images: m.images,
          mainOwnership: m.mainOwnership ?? undefined,
          mainOwner: m.mainOwner ?? undefined,
          mainOwnershipCircle: m.mainOwnershipCircle ?? undefined,
        }
      : undefined,
  } as BookingTable__MaterialBookingFragment
}
