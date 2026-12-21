import { beforeEach, describe, expect, it } from 'vitest'

import { OrganizationKind } from '@/domain/network/organizationKind'

import {
  clearOnboardingDraft,
  createInitialDraft,
  draftFromUrlIntent,
  isDraftReadyToFinalize,
  readOnboardingDraft,
  saveOnboardingDraft,
} from './onboardingDraft'

describe('onboardingDraft', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
  })

  it('creates a local authority network draft by default', () => {
    const draft = createInitialDraft('local_authority')
    expect(draft.mode).toBe('network')
    expect(draft.organizationKind).toBe(OrganizationKind.LocalAuthority)
    expect(isDraftReadyToFinalize(draft)).toBe(false)
  })

  it('maps marketing URL intents to the right initial draft', () => {
    const sig = draftFromUrlIntent('signature')
    expect(sig?.mode).toBe('network')
    expect(sig?.planIntent).toBe('signature')
    expect(sig?.organizationKind).toBe(OrganizationKind.LocalAuthority)

    const net = draftFromUrlIntent('network')
    expect(net?.mode).toBe('network')
    expect(net?.planIntent).toBe('network')
    expect(net?.audience).toBe('association')
    expect(net?.organizationKind).toBe(OrganizationKind.Association)

    const comm = draftFromUrlIntent('community')
    expect(comm?.mode).toBe('community')
    expect(comm?.audience).toBe('other')

    expect(draftFromUrlIntent('member')).toBeNull()
    expect(draftFromUrlIntent(null)).toBeNull()
  })

  it('persists, reads, and clears a draft in sessionStorage', () => {
    const draft = {
      ...createInitialDraft('local_authority'),
      name: 'Nantes Métropole',
      siret: '24440040400129',
      siren: '244400404',
      mutualisedServices: [{ key: 'technical', name: 'Services techniques' }],
    }
    expect(isDraftReadyToFinalize(draft)).toBe(true)

    saveOnboardingDraft(draft)
    const restored = readOnboardingDraft()
    expect(restored?.name).toBe('Nantes Métropole')
    expect(restored?.siret).toBe('24440040400129')
    expect(restored?.mutualisedServices).toHaveLength(1)

    clearOnboardingDraft()
    expect(readOnboardingDraft()).toBeNull()
  })
})

