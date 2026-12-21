import type { CommunityTypeValue } from '@/components/molecules/Form/Circles/CircleForm/newCircle/types'

export interface CommunityTypeOption {
  value: CommunityTypeValue
  i18nKey: string
}

/** Standard community types available to all networks and standalone groups. */
export const STANDARD_COMMUNITY_TYPES: CommunityTypeOption[] = [
  { value: 'association', i18nKey: 'association' },
  { value: 'third_place', i18nKey: 'thirdPlace' },
  { value: 'company', i18nKey: 'company' },
  { value: 'cooperative', i18nKey: 'cooperative' },
  { value: 'club', i18nKey: 'club' },
  { value: 'school', i18nKey: 'school' },
  { value: 'neighborhood', i18nKey: 'neighborhood' },
  { value: 'building', i18nKey: 'building' },
  { value: 'family', i18nKey: 'family' },
  { value: 'friends', i18nKey: 'friends' },
  { value: 'other', i18nKey: 'other' },
]

/** Public-sector community types reserved to LocalAuthority networks. */
export const LOCAL_AUTHORITY_COMMUNITY_TYPES: CommunityTypeOption[] = [
  { value: 'public_service', i18nKey: 'publicService' },
  { value: 'local_authority', i18nKey: 'localAuthority' },
]

/**
 * Single source of truth for selectable community types across onboarding and network management:
 * - LocalAuthority networks: Services + Local authorities + all 11 standard community types.
 * - Non-profit / Company / Other networks: ONLY the 11 standard community types.
 */
export const getCommunityTypeOptions = (
  isLocalAuthority: boolean
): CommunityTypeOption[] =>
  isLocalAuthority
    ? [...LOCAL_AUTHORITY_COMMUNITY_TYPES, ...STANDARD_COMMUNITY_TYPES]
    : STANDARD_COMMUNITY_TYPES

