import { Base64File } from '@utils/image'

import type { TerritoryLookupStatus } from '@/domain/territory/territoryLookupState'

/** Community type, stored as the snake_case value the API expects (CommunityType enum). */
export type CommunityTypeValue =
  | 'neighborhood'
  | 'building'
  | 'association'
  | 'company'
  | 'local_authority'
  | 'public_service'
  | 'third_place'
  | 'school'
  | 'cooperative'
  | 'club'
  | 'family'
  | 'friends'
  | 'other'

export interface CircleWizardFormData {
  name: string
  type: CommunityTypeValue
  /** Free-form label, used only when `type === 'other'`. */
  customTypeLabel: string
  address: string
  /** City extracted from the selected address — used for the preview display. */
  city: string
  latitude: string
  longitude: string
  explicitLocationLabel: string
  description: string
  indexable: boolean
  logo?: Base64File | null
  removeLogo?: boolean
  cover?: Base64File | null
  removeCover?: boolean
  /**
   * Local authorities only: identified by SIRET (`siret`), or — outside France or without a
   * SIRET — by a declared name and population (`declared`).
   */
  territoryMode: 'siret' | 'declared'
  /** SIRET digits, without spaces. */
  siret: string
  /** What the directory said about `siret`; form state only, never sent. */
  siretLookupStatus: TerritoryLookupStatus
  declaredTerritoryName: string
  /** Declared population digits. */
  declaredPopulation: string
}
