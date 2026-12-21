import type { MouseEvent } from 'react'

import type { useAuth } from '@/auth/useAuth'
import type { SearchResultRow__MaterialFragment } from '@/graphql/api/generated'

/** Helpers of `SearchResultRow`. */

/** Where a preview was opened from: a result row, or its pin on the map. */
export type PreviewSource = 'card' | 'map'

/** Opens the quick preview of `slug`; `trigger` gets the focus back when it closes. */
export type OpenPreview = (
  slug: string,
  trigger: HTMLElement | null,
  position?: number,
  source?: PreviewSource
) => void

/** A click the browser should handle itself: new tab or window, download, other button. */
export const isModifiedClick = (event: MouseEvent) =>
  event.button !== 0 ||
  event.metaKey ||
  event.ctrlKey ||
  event.shiftKey ||
  event.altKey

type AuthUser = ReturnType<typeof useAuth>['user']

/**
 * Owned by me or by one of my communities. `edit` alone is not enough: platform staff may edit
 * everything, and "yours" must not be written on every result for them.
 */
export const isOwnedByMe = (
  material: Pick<
    SearchResultRow__MaterialFragment,
    'mainOwnershipUser' | 'mainOwnershipCircle'
  >,
  user: AuthUser
): boolean => {
  if (!user) {
    return false
  }
  if (material.mainOwnershipUser) {
    return material.mainOwnershipUser.slug === user.slug
  }
  const circleSlug = material.mainOwnershipCircle?.slug

  return (
    !!circleSlug &&
    !!user.circleMemberships?.edges?.some(
      (edge) =>
        edge?.node?.status === 'ok' && edge.node.circle?.slug === circleSlug
    )
  )
}

/** What the material is to the viewer, as the search reads it (`Material.viewerRelation`). */
export type ViewerRelation = 'own' | 'coManaged' | 'none'

type RelationSource = Pick<
  SearchResultRow__MaterialFragment,
  'userActionAvailables' | 'mainOwnershipUser' | 'mainOwnershipCircle'
> & { viewerRelation?: string | null }

/**
 * The relation the search hit carries; outside a search (null), "own" when I can edit a
 * material owned by me or one of my communities, as the row guessed before the API told.
 */
export const viewerRelationOf = (
  material: RelationSource,
  user: AuthUser
): ViewerRelation => {
  const relation = material.viewerRelation
  if (relation === 'own' || relation === 'coManaged' || relation === 'none') {
    return relation
  }

  return material.userActionAvailables?.includes('edit') &&
    isOwnedByMe(material, user)
    ? 'own'
    : 'none'
}

/**
 * The units worth counting on a result: only with unit management and more than one unit.
 * "1 available" (or a single material's count) tells nothing, so it is left out (null).
 */
export const countedUnits = (
  instanceManagementEnabled: boolean | null | undefined,
  count: number | null | undefined
): number | null =>
  instanceManagementEnabled && typeof count === 'number' && count > 1
    ? count
    : null

/**
 * The circle whose pricing applies, when it is not the owner: how I can borrow the material.
 * Told by the "via {circle}" line under its name, never over its picture.
 */
export const accessVia = (material: {
  accessCircleSlug?: string | null
  accessCircleName?: string | null
  mainOwnershipCircle?: { slug?: string | null } | null
}): string | null => {
  const access = material.accessCircleName?.trim()

  return access &&
    material.accessCircleSlug !== material.mainOwnershipCircle?.slug
    ? access
    : null
}

export type ResultBadge =
  | { kind: 'own' }
  | { kind: 'coManaged' }
  /** The kind (or the name) of the owning community. */
  | { kind: 'community'; name: string }

/**
 * Badge over the picture of a result, by priority: yours › co-managed › the owning community,
 * named by its kind when known (`communityKind`). None when the material comes through
 * another circle (`accessVia`): the "via {circle}" line under its name says it, and a badge
 * naming the owner's kind over it would mislead.
 */
export const resultBadge = (
  material: RelationSource & {
    accessCircleSlug?: string | null
    accessCircleName?: string | null
  },
  user: AuthUser,
  communityKind: string | null | undefined
): ResultBadge | null => {
  const relation = viewerRelationOf(material, user)
  if (relation !== 'none') {
    return { kind: relation }
  }
  if (accessVia(material)) {
    return null
  }
  const name = communityKind || material.mainOwnershipCircle?.name

  return name ? { kind: 'community', name } : null
}
