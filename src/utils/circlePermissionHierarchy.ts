import type { CirclePermissionType } from '@/graphql/api/generated'

/** Permission rank: higher = more privileged. Owner > Admin > Member. */
const RANK: Record<CirclePermissionType, number> = {
  Owner: 3,
  Administrator: 2,
  Member: 1,
}

function rank(p: CirclePermissionType | string | undefined | null): number {
  if (!p || !(p in RANK)) return 0
  return RANK[p as CirclePermissionType]
}

/**
 * Whether the viewer can kick the target.
 * - Owner can kick Administrator or Member.
 * - Administrator can kick Member only.
 * - Member cannot kick anyone.
 * - Cannot kick yourself.
 */
export function canKick(
  viewerPermission: CirclePermissionType | string | undefined | null,
  targetPermission: CirclePermissionType | string | undefined | null,
  isTargetSelf: boolean
): boolean {
  if (isTargetSelf) return false
  const v = rank(viewerPermission)
  const t = rank(targetPermission)
  if (v <= 0 || t <= 0) return false
  if (v <= t) return false // same or lower rank
  return v >= 2 // at least Administrator
}
