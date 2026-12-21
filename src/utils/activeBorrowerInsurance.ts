import type { AuthUser__UserFragment } from '@/graphql/api/generated'
import { CommunitiesRoutes, UserRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

type InsuranceDoc = {
  validatedAt?: string | null
  expiresAt?: string | null
} | null

export function getActiveBorrowerInsuranceDocument(
  user: AuthUser__UserFragment | null | undefined,
  contextIri: string | null,
  isCircle: boolean
): InsuranceDoc {
  if (!user) {
    return null
  }
  if (isCircle && contextIri?.includes('/circles/')) {
    const membership = user.circleMemberships?.edges
      ?.map((e) => e?.node)
      .find((m) => m?.circle?.id === contextIri)
    return membership?.circle?.insuranceCertificateDocument ?? null
  }
  return user.insuranceCertificateDocument ?? null
}

/**
 * Path to upload or manage insurance (profile vs community edit).
 */
export function getInsuranceUploadPath(
  user: AuthUser__UserFragment | null | undefined,
  contextIri: string | null,
  isCircle: boolean
): string {
  if (isCircle && contextIri?.includes('/circles/') && user) {
    const membership = user.circleMemberships?.edges
      ?.map((e) => e?.node)
      .find((m) => m?.circle?.id === contextIri)
    const slug = membership?.circle?.slug
    if (slug) {
      return generatePath(CommunitiesRoutes.Edit, { slug })
    }
  }
  return UserRoutes.MyProfile
}

/**
 * Whether the active context books the material as its owner, the one case where the API
 * waives an insurance the material requires (BookingInsuranceRequirement): a community's
 * material in that community's context, a person's own material by that person. Booking in
 * another community's context makes that community the borrower, even for someone who also
 * administers the owning community.
 */
export function actsAsMaterialOwner(
  ownerIri: string | null | undefined,
  contextIri: string | null,
  isCircle: boolean,
  userIri: string | null | undefined
): boolean {
  if (!ownerIri) {
    return false
  }
  if (ownerIri.startsWith('/circles/')) {
    return isCircle && contextIri === ownerIri
  }
  return contextIri === ownerIri || userIri === ownerIri
}
