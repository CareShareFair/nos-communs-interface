import { renderHook } from '@testing-library/react'
import { GlobalState } from 'little-state-machine'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { writeLastLoginMethod } from '@/auth/lastLoginMethod'
import { registerWizardDefaultStore } from '@/components/views/accountManagement/registerWizard/registerWizardDefaultStore'
import { RegisterWizardPreferencesFormData } from '@/components/views/accountManagement/registerWizard/RegisterWizardHomeView.types'

import { useUpdateUserOnboardingSubmit } from './useUpdateUserOnboardingSubmit'

type MutationOptions = {
  onCompleted: (data: unknown) => void
  onError: (error: Error) => void
}

const mocks = vi.hoisted(() => ({
  updateUser: vi.fn(),
  captureEvent: vi.fn(),
  signin: vi.fn(),
  user: null as null | Record<string, unknown>,
}))

vi.mock('@apollo/client/react', () => ({
  useApolloClient: () => ({}),
  useMutation: () => [mocks.updateUser, { loading: false }],
}))
vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({
    captureEvent: mocks.captureEvent,
    captureException: vi.fn(),
  }),
}))
vi.mock('@/auth/useAuth', () => ({
  useAuth: () => ({ user: mocks.user, signin: mocks.signin }),
}))
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'fr' },
  }),
}))
vi.mock('react-toastify', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))
vi.mock('@/routing', () => ({ useNavigate: () => vi.fn() }))
// Nos Communs : la destination après l'inscription lit ?from= dans l'adresse (nuqs).
vi.mock('@/nosCommuns/retourApresInscription', () => ({
  useDestinationApresInscription: () => '/pooling',
}))
vi.mock('@/stores/addFromTemplatesStore', () => ({
  useAddFromTemplatesStore: () => ({ clearSelection: vi.fn() }),
}))

const preferences =
  registerWizardDefaultStore.preferences as RegisterWizardPreferencesFormData

const submit = () => {
  const { result } = renderHook(() =>
    useUpdateUserOnboardingSubmit({
      state: registerWizardDefaultStore as GlobalState,
      currentStep: 4,
      setCurrentStep: vi.fn(),
      clearStore: vi.fn(),
      updateErrors: vi.fn(),
    })
  )
  result.current.submit(preferences)
}

const succeed = () =>
  mocks.updateUser.mockImplementation(({ onCompleted }: MutationOptions) =>
    onCompleted({ updateUser: { user: { id: '/users/1' } } })
  )

const completedEvents = () =>
  mocks.captureEvent.mock.calls.filter(
    ([event]) => event === 'registration_completed'
  )

describe('useUpdateUserOnboardingSubmit — registration_completed', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
    mocks.user = {
      id: '/users/1',
      settings: { id: '/settings/1' },
      onboardingCompletedAt: null,
    }
  })

  it('is captured once with the provider when an SSO sign-up is completed', () => {
    writeLastLoginMethod({ type: 'sso', idpAlias: 'google' })
    succeed()

    submit()

    expect(completedEvents()).toEqual([
      [
        'registration_completed',
        { method: 'sso_google', step: 'preferences', invitation: 'none' },
      ],
    ])
    expect(mocks.signin.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.captureEvent.mock.invocationCallOrder[0]
    )
  })

  it('is not captured when the update fails', () => {
    writeLastLoginMethod({ type: 'sso', idpAlias: 'google' })
    mocks.updateUser.mockImplementation(({ onError }: MutationOptions) =>
      onError(new Error('Network error'))
    )

    submit()

    expect(completedEvents()).toHaveLength(0)
  })

  it('is not captured for an account whose onboarding was already complete', () => {
    writeLastLoginMethod({ type: 'sso', idpAlias: 'google' })
    mocks.user = { ...mocks.user, onboardingCompletedAt: '2026-01-01' }
    succeed()

    submit()

    expect(completedEvents()).toHaveLength(0)
  })

  it('is not captured when the person signed in with a password', () => {
    writeLastLoginMethod({ type: 'password' })
    succeed()

    submit()

    expect(completedEvents()).toHaveLength(0)
  })
})
