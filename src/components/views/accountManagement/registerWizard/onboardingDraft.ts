import type { CommunityTypeValue } from '@/components/molecules/Form/Circles/CircleForm/newCircle/types'
import type { PendingMutualisedService } from '@/components/views/networks/new/networkWizardTypes'
import { OrganizationKind } from '@/domain/network/organizationKind'
import type { ChildCollectivityCandidate } from '@/domain/territory/childCollectivities'

import type { NetworkPlanIntent, RegistrationIntent } from './registrationIntent'

export type OnboardingAudience =
  | 'individual'
  | 'local_authority'
  | 'association'
  | 'other'

export type OnboardingStructureMode = 'network' | 'community'

export type OnboardingCommunityType = CommunityTypeValue

export type DraftCustomCommunityType = CommunityTypeValue

export interface DraftCustomCommunity {
  key: string
  name: string
  type: DraftCustomCommunityType
  /** Optional key of another DraftCustomCommunity to nest underneath. */
  parentKey?: string | null
}

export interface OnboardingDraft {
  audience: Exclude<OnboardingAudience, 'individual'>
  mode: OnboardingStructureMode
  planIntent?: NetworkPlanIntent
  organizationKind?: OrganizationKind
  communityType?: OnboardingCommunityType
  name: string
  siret?: string
  siren?: string
  address?: string
  city?: string
  latitude?: string
  longitude?: string
  territoryLevelLabel?: string | null
  childCollectivities: ChildCollectivityCandidate[]
  mutualisedServices: PendingMutualisedService[]
  customCommunities: DraftCustomCommunity[]
}

const DRAFT_STORAGE_KEY = 'communo_onboarding_draft'

export const createInitialDraft = (
  audience: Exclude<OnboardingAudience, 'individual'>,
  options?: {
    mode?: OnboardingStructureMode
    planIntent?: NetworkPlanIntent
  }
): OnboardingDraft => {
  if (audience === 'local_authority') {
    return {
      audience,
      mode: 'network',
      planIntent: options?.planIntent,
      organizationKind: OrganizationKind.LocalAuthority,
      name: '',
      childCollectivities: [],
      mutualisedServices: [],
      customCommunities: [],
    }
  }

  if (audience === 'association') {
    const mode = options?.mode ?? 'network'
    return {
      audience,
      mode,
      planIntent: mode === 'network' ? options?.planIntent : undefined,
      organizationKind:
        mode === 'network' ? OrganizationKind.Association : undefined,
      communityType: 'association',
      name: '',
      childCollectivities: [],
      mutualisedServices: [],
      customCommunities: [],
    }
  }

  const mode = options?.mode ?? 'community'
  return {
    audience,
    mode,
    planIntent: mode === 'network' ? options?.planIntent : undefined,
    organizationKind:
      mode === 'network' ? OrganizationKind.Company : undefined,
    communityType: 'other',
    name: '',
    childCollectivities: [],
    mutualisedServices: [],
    customCommunities: [],
  }
}

export const draftFromUrlIntent = (
  intent: RegistrationIntent | null
): OnboardingDraft | null => {
  if (intent === 'signature') {
    return createInitialDraft('local_authority', {
      mode: 'network',
      planIntent: 'signature',
    })
  }
  if (intent === 'network') {
    return createInitialDraft('association', {
      mode: 'network',
      planIntent: 'network',
    })
  }
  if (intent === 'community') {
    return createInitialDraft('other', {
      mode: 'community',
    })
  }
  return null
}

export const isDraftReadyToFinalize = (
  draft: OnboardingDraft | null | undefined
): boolean => {
  if (!draft) return false
  return draft.name.trim().length >= 2
}

export const saveOnboardingDraft = (draft: OnboardingDraft): void => {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft))
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export const readOnboardingDraft = (): OnboardingDraft | null => {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<OnboardingDraft>
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof parsed.name !== 'string' ||
      (parsed.mode !== 'network' && parsed.mode !== 'community') ||
      (parsed.audience !== 'local_authority' &&
        parsed.audience !== 'association' &&
        parsed.audience !== 'other')
    ) {
      return null
    }
    return {
      audience: parsed.audience,
      mode: parsed.mode,
      planIntent: parsed.planIntent,
      organizationKind: parsed.organizationKind,
      communityType: parsed.communityType,
      name: parsed.name,
      siret: parsed.siret,
      siren: parsed.siren,
      address: parsed.address,
      city: parsed.city,
      latitude: parsed.latitude,
      longitude: parsed.longitude,
      territoryLevelLabel: parsed.territoryLevelLabel ?? null,
      childCollectivities: Array.isArray(parsed.childCollectivities)
        ? parsed.childCollectivities
        : [],
      mutualisedServices: Array.isArray(parsed.mutualisedServices)
        ? parsed.mutualisedServices
        : [],
      customCommunities: Array.isArray(parsed.customCommunities)
        ? parsed.customCommunities
        : [],
    }
  } catch {
    return null
  }
}

export const clearOnboardingDraft = (): void => {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.removeItem(DRAFT_STORAGE_KEY)
  } catch {
    // Ignore storage errors.
  }
}

