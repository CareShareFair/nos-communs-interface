import { CirclePermissionType } from '@/graphql/api/generated'

import { FOR_ME } from '../searchParams'

/**
 * "For whom" of the connected home and of a booking link (`for`): myself, or a circle I
 * administer. It travels as a per-request context header, never as a global context switch;
 * "for me" sends my own user IRI explicitly, otherwise the API falls back to my last global
 * context. The search page itself makes no such choice since COM-269: it searches in the
 * global context. Pure functions, so the rules are tested on their own.
 */

export type AdministeredCircle = { slug: string; name: string }

/** Just what `administeredCircles` reads of the signed-in user. */
type MembershipsOwner =
  | {
      circleMemberships?: {
        edges?: ReadonlyArray<{
          node?: {
            status?: string | null
            permission?: string | null
            circle?: { slug?: string | null; name?: string | null } | null
          } | null
        } | null> | null
      } | null
    }
  | null
  | undefined

const MANAGER_PERMISSIONS: ReadonlySet<string> = new Set([
  CirclePermissionType.Owner,
  CirclePermissionType.Administrator,
])

/**
 * Circles I may search for: active membership with the Owner or Administrator permission,
 * the very rule the API applies to the context header (`ContextEventSubscriber`). Sorted by
 * name.
 */
export const administeredCircles = (
  user: MembershipsOwner
): AdministeredCircle[] => {
  const bySlug = new Map<string, AdministeredCircle>()
  for (const edge of user?.circleMemberships?.edges ?? []) {
    const node = edge?.node
    const slug = node?.circle?.slug
    if (
      !slug ||
      node?.status !== 'ok' ||
      !MANAGER_PERMISSIONS.has(node.permission ?? '')
    ) {
      continue
    }
    bySlug.set(slug, { slug, name: node.circle?.name || slug })
  }

  return Array.from(bySlug.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  )
}

export const circleIri = (slug: string): string => `/circles/${slug}`
export const networkIri = (slug: string): string => `/networks/${slug}`

const circleSlugOfIri = (iri: string | null | undefined): string | null =>
  iri?.match(/^\/circles\/([^/?#]+)$/)?.[1] ?? null

export type ForWho = {
  /** `FOR_ME` or the slug of an administered circle. */
  value: string
  /** The `for` of the URL when it names a circle I do not administer (shared URL). */
  rejected: string | null
}

/**
 * The `for` actually used. Without one in the URL: the global context when it is a circle I
 * administer, myself otherwise (a network context included: V1 never searches "for a
 * network"). A circle I do not administer falls back to myself and is reported as rejected.
 */
export const resolveForWho = (
  forParam: string | null,
  administered: ReadonlyArray<AdministeredCircle>,
  globalContextIri: string | null
): ForWho => {
  const slugs = new Set(administered.map((circle) => circle.slug))
  if (forParam === FOR_ME) {
    return { value: FOR_ME, rejected: null }
  }
  if (forParam) {
    return slugs.has(forParam)
      ? { value: forParam, rejected: null }
      : { value: FOR_ME, rejected: forParam }
  }
  const globalSlug = circleSlugOfIri(globalContextIri)

  return {
    value: globalSlug && slugs.has(globalSlug) ? globalSlug : FOR_ME,
    rejected: null,
  }
}

/** Context header of a `for` value: my own IRI for myself, the circle's IRI otherwise. */
export const forWhoContextIri = (
  value: string,
  userIri: string | null | undefined
): string | null => (value === FOR_ME ? (userIri ?? null) : circleIri(value))
