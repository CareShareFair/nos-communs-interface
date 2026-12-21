import { GlobalState } from 'little-state-machine'
import { describe, expect, it } from 'vitest'

import { RegisterWizardPreferencesFormData } from '@/components/views/accountManagement/registerWizard/RegisterWizardHomeView.types'
import { registerWizardDefaultStore } from '@/components/views/accountManagement/registerWizard/registerWizardDefaultStore'
import {
  CommunicationMode,
  ThemeMode,
  WeekStartDay,
} from '@/graphql/api/generated'

import { buildUpdateUserInput } from './buildUpdateUserInput'

const baseState: GlobalState = {
  ...registerWizardDefaultStore,
  credentials: { email: 'someone@example.com', password: 'super-secret' },
  personalInformations: {
    ...registerWizardDefaultStore.personalInformations,
    firstname: 'Ada',
    lastname: 'Lovelace',
  },
  invitationId: 'invitation-42',
  token: 'confirmation-token',
} as GlobalState

const preferencesData: RegisterWizardPreferencesFormData = {
  themeMode: ThemeMode.Dark,
  abbreviatedName: true,
  preferedCommunicationMode: CommunicationMode.Phone,
  weekStartDay: WeekStartDay.Monday,
}

const authUser = { id: '/users/1', settings: { id: '/settings/1' } }

describe('buildUpdateUserInput', () => {
  it('targets the authenticated user and marks onboarding complete', () => {
    const input = buildUpdateUserInput(
      baseState,
      preferencesData,
      authUser,
      'en-US'
    )

    expect(input.id).toBe(authUser.id)
    expect(input.settings?.id).toBe(authUser.settings.id)
    expect(input.completeOnboarding).toBe(true)
    expect(input.firstname).toBe('Ada')
    expect(input.lastname).toBe('Lovelace')
  })

  it('never sends create-only fields (password/email/token/invitationId/templateIds)', () => {
    const input = buildUpdateUserInput(
      baseState,
      preferencesData,
      authUser,
      'en-US'
    ) as Record<string, unknown>

    expect(input.password).toBeUndefined()
    expect(input.email).toBeUndefined()
    expect(input.token).toBeUndefined()
    expect(input.invitationId).toBeUndefined()
    expect(input.templateIds).toBeUndefined()
  })

  it('omits avatar when the store has none', () => {
    const input = buildUpdateUserInput(
      baseState,
      preferencesData,
      authUser,
      'en-US'
    )

    expect(input.avatar).toBeUndefined()
  })
})
