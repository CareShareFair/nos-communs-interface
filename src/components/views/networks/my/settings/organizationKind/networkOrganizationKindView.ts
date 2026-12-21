import type { IconType } from 'react-icons'
import { LuBriefcase, LuLandmark, LuUsers } from 'react-icons/lu'

import {
  OrganizationKind,
  type OrganizationKind as OrganizationKindValue,
} from '@/domain/network/organizationKind'

import {
  canReadNetworkTerritory,
  type NetworkTerritoryData,
} from '../territory/networkTerritoryView'

export const ORGANIZATION_KIND_ICONS: Record<OrganizationKindValue, IconType> =
  {
    [OrganizationKind.Association]: LuUsers,
    [OrganizationKind.Company]: LuBriefcase,
    [OrganizationKind.LocalAuthority]: LuLandmark,
  }

/**
 * Who sees the "Type de réseau" card: whoever may change the kind, i.e. manage the licence —
 * the API's rule for `updateOrganizationKindNetwork`, the same as for the territory. The kind
 * itself is readable by anyone, so the territory fields tell: field security nulls them all for
 * any other reader.
 */
export const canChangeOrganizationKind = (
  network: NetworkTerritoryData | null | undefined
) => canReadNetworkTerritory(network)

/**
 * What changing the kind from `current` to `next` implies, for the warning under the choices:
 * - `territoryRemoved`: the network stops being a local authority, its territory goes;
 * - `priceChanges`: another kind, so another price at the next payment;
 * - `none`: first choice, or no change.
 */
export const organizationKindChange = (
  current: OrganizationKindValue | null,
  next: OrganizationKindValue | null
): 'territoryRemoved' | 'priceChanges' | 'none' => {
  if (!current || !next || current === next) return 'none'
  return current === OrganizationKind.LocalAuthority
    ? 'territoryRemoved'
    : 'priceChanges'
}
