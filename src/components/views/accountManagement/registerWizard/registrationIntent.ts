import type { ProfileKey } from './steps/congratulations/profiles/profilesConfig'

export type RegistrationIntent =
  'network' | 'signature' | 'community' | 'member'

export type NetworkPlanIntent = 'network' | 'signature'

export type GuidedOrganizationIntent = 'network' | 'signature' | 'community'

const STORAGE_KEY = 'communo_registration_intent'

const VALID_INTENTS: ReadonlySet<string> = new Set<RegistrationIntent>([
  'network',
  'signature',
  'community',
  'member',
])

export const parseRegistrationIntent = (
  raw: string | null | undefined
): RegistrationIntent | null => {
  if (!raw) {
    return null
  }
  const normalized = raw.trim().toLowerCase()
  return VALID_INTENTS.has(normalized)
    ? (normalized as RegistrationIntent)
    : null
}

export const isNetworkIntent = (
  intent: RegistrationIntent | null | undefined
): intent is NetworkPlanIntent => intent === 'network' || intent === 'signature'

export const isGuidedOrganizationIntent = (
  intent: RegistrationIntent | null | undefined
): intent is GuidedOrganizationIntent =>
  intent === 'network' || intent === 'signature' || intent === 'community'

export const intentToProfileKey = (intent: RegistrationIntent): ProfileKey => {
  if (intent === 'network' || intent === 'signature') {
    return 'federator'
  }
  if (intent === 'community') {
    return 'animator'
  }
  return 'member'
}

export const saveRegistrationIntent = (intent: RegistrationIntent): void => {
  if (typeof window === 'undefined') {
    return
  }
  try {
    window.sessionStorage.setItem(STORAGE_KEY, intent)
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export const readRegistrationIntent = (): RegistrationIntent | null => {
  if (typeof window === 'undefined') {
    return null
  }
  try {
    return parseRegistrationIntent(window.sessionStorage.getItem(STORAGE_KEY))
  } catch {
    return null
  }
}

export const clearRegistrationIntent = (): void => {
  if (typeof window === 'undefined') {
    return
  }
  try {
    window.sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage errors.
  }
}
