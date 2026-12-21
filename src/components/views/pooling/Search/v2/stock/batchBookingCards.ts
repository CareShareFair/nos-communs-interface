import type { BookingTable__MaterialBookingFragment } from '@/graphql/api/generated'

import {
  type BatchBookingRequest,
  type BatchReportRow,
  lineQuantity,
} from './batchBooking'

/** Who the requests were made for: the person, and the community when in its context. */
export type BatchBorrower = {
  user: {
    id: string
    slug?: string | null
    fullname?: string | null
    avatar?: { id?: string; contentUrl?: string | null } | null
  } | null
  circle: {
    id: string
    name: string
    slug?: string | null
    logo?: { id?: string; contentUrl?: string | null } | null
  } | null
}

/**
 * A `Y-m-d` day as the local midnight of that day. The cards parse their dates with `new Date`,
 * which reads a bare `Y-m-d` as UTC midnight: west of UTC, that is the evening before.
 */
const localDay = (day: string): string => `${day}T00:00:00`

/**
 * The requests sent by the batch as {@link BookingCard} reads them (COM-281), built from what
 * the confirmation already knows — the line, its picture, who lends it, the dates, the borrower
 * — rather than fetched again: the stack of cards shows the moment the report comes back. Each
 * card links to its request's page by the `bookingId` of the report.
 */
export const batchBookingCards = (
  rows: BatchReportRow[],
  request: BatchBookingRequest,
  borrower: BatchBorrower
): BookingTable__MaterialBookingFragment[] =>
  rows
    .filter((row) => row.status === 'sent' && row.bookingId !== null)
    .map(({ line, bookingId }) => {
      const owner = line.owner
      const ownerPicture = owner.src
        ? { id: `${line.materialId}-owner`, contentUrl: owner.src }
        : null

      return {
        __typename: 'MaterialBooking',
        id: bookingId as string,
        slug: '',
        status: 'pending',
        requestedQuantity: lineQuantity(line),
        startDate: localDay(request.from),
        endDate: localDay(request.to),
        price: null,
        periods: [],
        user: borrower.user
          ? {
              __typename: 'User',
              id: borrower.user.id,
              slug: borrower.user.slug ?? '',
              fullname: borrower.user.fullname ?? '',
              avatar: borrower.user.avatar ?? null,
            }
          : undefined,
        circle: borrower.circle
          ? {
              __typename: 'Circle',
              id: borrower.circle.id,
              name: borrower.circle.name,
              slug: borrower.circle.slug ?? '',
              logo: borrower.circle.logo ?? null,
            }
          : undefined,
        material: {
          __typename: 'Material',
          id: `/materials/${line.materialId}`,
          name: line.name,
          slug: line.slug,
          images: {
            edges: line.cover
              ? [
                  {
                    node: {
                      id: `${line.materialId}-cover`,
                      contentUrl: line.cover,
                    },
                  },
                ]
              : [],
          },
          mainOwnershipCircle:
            owner.kind === 'circle'
              ? {
                  __typename: 'Circle',
                  id: `${line.materialId}-circle`,
                  slug: '',
                  name: owner.label,
                  logo: ownerPicture,
                }
              : undefined,
          mainOwner:
            owner.kind === 'user'
              ? {
                  __typename: 'User',
                  id: `${line.materialId}-user`,
                  slug: '',
                  fullname: owner.label,
                  avatar: ownerPicture,
                }
              : undefined,
        },
      } as unknown as BookingTable__MaterialBookingFragment
    })

type MemberUser =
  | {
      id: string
      slug?: string | null
      fullname?: string | null
      avatar?: { id?: string; contentUrl?: string | null } | null
      circleMemberships?: {
        edges?: Array<{
          node?: {
            circle?: {
              id: string
              slug?: string | null
              name: string
              logo?: { id?: string; contentUrl?: string | null } | null
            } | null
          } | null
        } | null> | null
      } | null
    }
  | null
  | undefined

/**
 * The borrower the cards show: the person, and the community of the context when there is one
 * — with its logo when the person is a member of it, its name alone otherwise.
 */
export const borrowerOf = (
  user: MemberUser,
  circleIri: string | null,
  circleName: string | null
): BatchBorrower => {
  const member = circleIri
    ? (user?.circleMemberships?.edges ?? [])
        .map((edge) => edge?.node?.circle)
        .find((circle) => circle?.id === circleIri)
    : null

  return {
    user: user
      ? {
          id: user.id,
          slug: user.slug,
          fullname: user.fullname,
          avatar: user.avatar,
        }
      : null,
    circle: circleIri
      ? (member ?? {
          id: circleIri,
          name: circleName ?? '',
          slug: null,
          logo: null,
        })
      : null,
  }
}
