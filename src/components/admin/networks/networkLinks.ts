import { canonicalise } from '@/components/admin/list/core/canonicalise'
import {
  emptyListSpec,
  type ListSpec,
} from '@/components/admin/list/core/listSpec'
import { listHref } from '@/components/admin/list/listHref'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'

/**
 * A network's communities and members as lists of their own. Each spec is both the counter of
 * the row (the server counts with the same compiler) and the cross-link: the list it
 * opens has exactly the total the row shows. Demo rows are counted, as the server's counters
 * count them (`back/src/Admin/List/README.md`, "Networks and communities").
 */

/** Its communities that are not disabled: `communitiesCount`. */
export const networkCommunitiesSpec = (slug: string): ListSpec =>
  canonicalise({
    ...emptyListSpec('community'),
    includeDemo: true,
    filters: [
      { field: 'networkSlug', op: 'eq', values: [slug] },
      { field: 'disabled', op: 'in', values: ['false'] },
    ],
  })

/**
 * The people with a validated membership in one of its communities: `membersCount`. Under a
 * membership status, `network` reads community memberships only: its managers are not members
 * by that title.
 */
export const networkMembersSpec = (slug: string): ListSpec =>
  canonicalise({
    ...emptyListSpec('user'),
    includeDemo: true,
    filters: [
      { field: 'network', op: 'in', values: [slug] },
      { field: 'membershipStatus', op: 'in', values: ['ok'] },
    ],
  })

export const networkCommunitiesHref = (slug: string): string =>
  listHref(AdminRoutes.Communities, networkCommunitiesSpec(slug))

export const networkMembersHref = (slug: string): string =>
  listHref(AdminRoutes.Users, networkMembersSpec(slug))

/** The networks list with the preview of one network open (the palette's records). */
export const networkPeekHref = (id: string): string =>
  listHref(AdminRoutes.Networks, null, { peek: id })
