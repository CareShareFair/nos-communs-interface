import type { ListFieldConfig } from '@/components/admin/list/core/entityConfig'
import type { AdminUserTableRow } from '@/components/molecules/Table/User/useAdminUserTableColumns'

/**
 * The communities and networks of the users list (`back/src/Admin/List/README.md`,
 * "Multi-valued fields"). Values are slugs, searched and named by `useUsersValueTransport`.
 * « Communauté est X » reads validated memberships, unless « Statut d'adhésion » says
 * otherwise: it then applies to the same membership (« en attente dans X »). A network counts
 * its managers too, except under a status. The columns sort by the first name of each list.
 */

/** A user holds several communities, matched by any of them. */
const MULTI_OPS = ['in', 'not_in', 'is_empty', 'is_not_empty'] as const

/** The statuses of a community membership, as stored (`CircleMembership::STATUS_*`). */
export const MEMBERSHIP_STATUSES = [
  'pending',
  'invited',
  'ok',
  'rejected',
  'left',
  'refused',
  'kicked',
  'cancelled',
] as const

const T = 'admin:list.users'

export const USER_MEMBERSHIP_FIELDS: readonly ListFieldConfig<AdminUserTableRow>[] =
  [
    {
      id: 'community',
      type: 'choice',
      labelKey: `${T}.fields.community`,
      ops: MULTI_OPS,
      facetable: true,
      groupable: true,
      multiValued: true,
      values: {
        source: 'community',
        emptyLabelKey: `${T}.values.noCommunity`,
        notEmptyLabelKey: `${T}.values.someCommunity`,
      },
      column: 'communities',
    },
    {
      id: 'membershipStatus',
      type: 'choice',
      labelKey: `${T}.fields.membershipStatus`,
      choices: MEMBERSHIP_STATUSES.map((value) => ({
        value,
        labelKey: `${T}.membershipStatus.${value}`,
      })),
      ops: ['in', 'not_in'],
      column: 'communities',
    },
    {
      id: 'firstCommunityName',
      type: 'text',
      labelKey: `${T}.fields.communities`,
      ops: [],
      sortable: true,
      column: 'communities',
    },
    {
      id: 'network',
      type: 'choice',
      labelKey: `${T}.fields.network`,
      ops: MULTI_OPS,
      facetable: true,
      groupable: true,
      multiValued: true,
      values: {
        source: 'network',
        emptyLabelKey: `${T}.values.noNetwork`,
        notEmptyLabelKey: `${T}.values.someNetwork`,
      },
      column: 'networks',
    },
    {
      id: 'firstNetworkName',
      type: 'text',
      labelKey: `${T}.fields.networks`,
      ops: [],
      sortable: true,
      column: 'networks',
    },
  ]
