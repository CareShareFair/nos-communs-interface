import { NetworkOrganizationKind } from '@/graphql/api/generated'

import { PlanSlug } from '../subscription/plans'

/**
 * The kind of organisation running a network, as the mutation `updateOrganizationKindNetwork`
 * takes it (raw values). The API reads it back as the PHP enum's case name
 * (`Association`, `Company`, `LocalAuthority`): {@link organizationKindFromApi} folds both.
 */
export const OrganizationKind = {
  Association: 'association',
  Company: 'company',
  LocalAuthority: 'local_authority',
} as const

export type OrganizationKind =
  (typeof OrganizationKind)[keyof typeof OrganizationKind]

/** In the order the settings offer them. */
export const ORGANIZATION_KINDS: readonly OrganizationKind[] = [
  OrganizationKind.Association,
  OrganizationKind.Company,
  OrganizationKind.LocalAuthority,
]

const FROM_CASE_NAME: Record<NetworkOrganizationKind, OrganizationKind> = {
  [NetworkOrganizationKind.Association]: OrganizationKind.Association,
  [NetworkOrganizationKind.Company]: OrganizationKind.Company,
  [NetworkOrganizationKind.LocalAuthority]: OrganizationKind.LocalAuthority,
}

const isOrganizationKind = (value: string): value is OrganizationKind =>
  (ORGANIZATION_KINDS as readonly string[]).includes(value)

/**
 * The kind as the API returned it — a case name, or a raw value should the API ever expose
 * those — normalised to the raw value; null when not told yet or unknown to this client.
 */
export const organizationKindFromApi = (
  kind: NetworkOrganizationKind | string | null | undefined
): OrganizationKind | null => {
  if (!kind) return null
  if (Object.prototype.hasOwnProperty.call(FROM_CASE_NAME, kind)) {
    return FROM_CASE_NAME[kind as NetworkOrganizationKind]
  }
  return isOrganizationKind(kind) ? kind : null
}

export const isLocalAuthorityKind = (
  kind: NetworkOrganizationKind | string | null | undefined
) => organizationKindFromApi(kind) === OrganizationKind.LocalAuthority

/** Translation key segment of a kind (`networks.edit.organizationKind.kinds.<key>`). */
export const organizationKindKey = (kind: OrganizationKind) =>
  kind === OrganizationKind.LocalAuthority ? 'localAuthority' : kind

/**
 * The "Collectivité" block of the subscription settings — the territory and the population
 * the licence is billed on — only makes sense for a local authority on the Signature plan,
 * the only plan with a local-authority price.
 */
export const showsNetworkTerritory = ({
  planSlug,
  organizationKind,
}: {
  planSlug: string | null | undefined
  organizationKind: NetworkOrganizationKind | string | null | undefined
}) => planSlug === PlanSlug.Signature && isLocalAuthorityKind(organizationKind)
