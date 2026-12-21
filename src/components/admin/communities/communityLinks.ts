import { canonicalise } from '@/components/admin/list/core/canonicalise'
import {
  emptyListSpec,
  type ListSpec,
} from '@/components/admin/list/core/listSpec'
import { listHref } from '@/components/admin/list/listHref'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'

/**
 * A community's members and pending requests as lists of users. Each spec is both the counter
 * of the row (the server counts with the same compiler) and the cross-link: the list it
 * opens has exactly the total the row shows. Fictitious users are counted, as the server's
 * counters count them.
 */
const membershipsSpec = (slug: string, status: string): ListSpec =>
  canonicalise({
    ...emptyListSpec('user'),
    includeDemo: true,
    filters: [
      { field: 'community', op: 'in', values: [slug] },
      { field: 'membershipStatus', op: 'in', values: [status] },
    ],
  })

/** Its validated members: `membersCount`. */
export const communityMembersSpec = (slug: string) =>
  membershipsSpec(slug, 'ok')

/** The requests waiting for an answer: `pendingMembershipRequestsCount`. */
export const communityPendingSpec = (slug: string) =>
  membershipsSpec(slug, 'pending')

export const communityMembersHref = (slug: string): string =>
  listHref(AdminRoutes.Users, communityMembersSpec(slug))

export const communityPendingHref = (slug: string): string =>
  listHref(AdminRoutes.Users, communityPendingSpec(slug))

/** The communities list with the preview of one community open (the palette's records). */
export const communityPeekHref = (id: string): string =>
  listHref(AdminRoutes.Communities, null, { peek: id })
