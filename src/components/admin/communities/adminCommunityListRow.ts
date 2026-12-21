import type { AdminCommunitiesList_CircleFragment } from '@/graphql/api/generated'

export type CommunityVitality = 'new' | 'active' | 'asleep'

/**
 * A row of the communities list: the community as `adminCircles(spec:)` serves it, with the
 * admin-only counters, vitality and status the server hydrates per page (null for non-admins).
 */
export type AdminCommunityListRow = Omit<
  AdminCommunitiesList_CircleFragment,
  'vitality'
> & {
  readonly vitality?: CommunityVitality
}
