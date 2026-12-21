import type {
  BookingTable__MaterialBookingFragment,
  ShowMaterial__MaterialBookingFragment,
  ShowMaterial_MainOwnerCircleQuery,
  ShowMaterialQuery,
} from '@/graphql/api/generated'

type PageMaterial = NonNullable<ShowMaterialQuery['material']>
type OwnerCircle = ShowMaterial_MainOwnerCircleQuery['circle']

/**
 * Enriches a booking from the material show page with {@link PageMaterial} / owner circle
 * so {@link BookingCard} receives mainOwner / mainOwnershipCircle like list views.
 */
export function mergeShowMaterialBookingForBookingCard(
  booking: ShowMaterial__MaterialBookingFragment,
  pageMaterial: PageMaterial,
  ownerCircle: OwnerCircle | null | undefined
): BookingTable__MaterialBookingFragment {
  const m = booking.material
  if (!m) {
    throw new Error(
      'mergeShowMaterialBookingForBookingCard: booking.material is required'
    )
  }

  const ownerIri = pageMaterial.mainOwnership?.ownerIRI
  const isCircleOwner = Boolean(ownerIri?.startsWith('/circles/'))
  const mo = pageMaterial.mainOwner

  return {
    __typename: 'MaterialBooking',
    id: booking.id,
    slug: booking.slug,
    status: booking.status,
    requestedQuantity: booking.requestedQuantity,
    startDate: booking.startDate,
    endDate: booking.endDate,
    price: booking.price,
    user: booking.user
      ? {
          __typename: 'User',
          id: booking.user.id,
          slug: booking.user.slug,
          firstname: booking.user.firstname,
          lastname: booking.user.lastname,
          fullname: booking.user.fullname,
          gender: booking.user.gender,
          avatar: booking.user.avatar,
        }
      : undefined,
    circle: booking.circle ?? undefined,
    periods: booking.periods,
    material: {
      __typename: 'Material',
      id: m.id,
      name: m.name,
      slug: m.slug,
      images: m.images,
      mainOwnership: pageMaterial.mainOwnership ?? undefined,
      mainOwner:
        !isCircleOwner && mo
          ? {
              __typename: 'User',
              id: mo.id,
              slug: mo.slug,
              firstname: mo.firstname,
              lastname: mo.lastname,
              fullname: mo.fullname,
              gender: mo.gender,
              avatar: mo.avatar,
            }
          : undefined,
      mainOwnershipCircle:
        isCircleOwner && ownerCircle
          ? {
              __typename: 'Circle',
              id: ownerCircle.id,
              slug: ownerCircle.slug,
              name: ownerCircle.name,
              logo: ownerCircle.logo,
              insuranceCertificateDocument:
                ownerCircle.insuranceCertificateDocument,
            }
          : undefined,
    },
  } as BookingTable__MaterialBookingFragment
}
