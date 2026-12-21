import { renderHook, waitFor } from '@testing-library/react'
import { GlobalState } from 'little-state-machine'
import type { ReactElement } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { registerWizardDefaultStore } from '@/components/views/accountManagement/registerWizard/registerWizardDefaultStore'
import { RegisterWizardPreferencesFormData } from '@/components/views/accountManagement/registerWizard/RegisterWizardHomeView.types'

import { usePreferencesStep } from './usePreferencesStep'

type MutationOptions = {
  onCompleted: (data: unknown) => void
  onError: (error: Error) => void
}

const mocks = vi.hoisted(() => ({
  createUser: vi.fn(),
  captureEvent: vi.fn(),
  signinWithPassword: vi.fn(),
  navigate: vi.fn(),
  state: undefined as unknown,
}))

vi.mock('@apollo/client/react', () => ({
  useMutation: () => [mocks.createUser, { loading: false }],
}))
vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({
    captureEvent: mocks.captureEvent,
    captureException: vi.fn(),
  }),
}))
vi.mock('@/auth/useAuth', () => ({
  useAuth: () => ({
    user: null,
    signinWithPassword: mocks.signinWithPassword,
  }),
}))
vi.mock('little-state-machine', () => ({
  useStateMachine: () => ({
    state: mocks.state,
    actions: {
      updatePreferences: vi.fn(),
      updateErrors: vi.fn(),
      clearAction: vi.fn(),
    },
  }),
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
vi.mock('nuqs', () => ({ useQueryState: () => [null, vi.fn()] }))
vi.mock('@/components/ui/color-mode', () => ({
  useColorMode: () => ({ colorMode: 'light', setColorMode: vi.fn() }),
}))
vi.mock('@/components/wizard/StepWizardContext', () => ({
  useStepWizard: () => ({ currentStep: 4, setCurrentStep: vi.fn() }),
}))
vi.mock('@/routing', () => ({ useNavigate: () => mocks.navigate }))
vi.mock('@/stores/addFromTemplatesStore', () => ({
  useAddFromTemplatesStore: () => ({ clearSelection: vi.fn() }),
}))
vi.mock('./useUpdateUserOnboardingSubmit', () => ({
  useUpdateUserOnboardingSubmit: () => ({ submit: vi.fn(), loading: false }),
}))
vi.mock('./PreferencesForm', () => ({ PreferencesForm: () => null }))
vi.mock('./preferencesPreview', () => ({ PreferencesPreview: () => null }))

const preferences = registerWizardDefaultStore.preferences

const wizardState = (overrides: Partial<GlobalState> = {}): GlobalState =>
  ({
    ...registerWizardDefaultStore,
    credentials: {
      email: 'someone@example.com',
      password: 'super-secret',
      acceptTerms: true,
    },
    personalInformations: {
      ...registerWizardDefaultStore.personalInformations,
      firstname: 'Ada',
      lastname: 'Lovelace',
    },
    ...overrides,
  }) as GlobalState

/** The `onSubmit` handed to the (mocked) PreferencesForm inside `left`. */
const submitPreferences = (left: ReactElement) => {
  const form = (left.props as { children: ReactElement }).children
  const { onSubmit } = form.props as {
    onSubmit: (data: RegisterWizardPreferencesFormData) => void
  }
  onSubmit(preferences as RegisterWizardPreferencesFormData)
}

const completedEvents = () =>
  mocks.captureEvent.mock.calls.filter(
    ([event]) => event === 'registration_completed'
  )

describe('usePreferencesStep — registration_completed', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.state = wizardState()
    mocks.signinWithPassword.mockResolvedValue(undefined)
  })

  it('is captured once, after sign-in, when the account is created', async () => {
    mocks.createUser.mockImplementation(({ onCompleted }: MutationOptions) =>
      onCompleted({ createUser: { user: { id: '/users/1' } } })
    )
    const { result } = renderHook(() => usePreferencesStep())

    submitPreferences(result.current.left)

    await waitFor(() => expect(mocks.navigate).toHaveBeenCalled())
    expect(completedEvents()).toEqual([
      [
        'registration_completed',
        { method: 'password', step: 'preferences', invitation: 'none' },
      ],
    ])
    expect(mocks.signinWithPassword.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.captureEvent.mock.invocationCallOrder[0]
    )
  })

  it('carries the invitation kind, never what was typed', async () => {
    mocks.state = wizardState({ invitedCircleSlug: 'lyon-velo-club' })
    mocks.createUser.mockImplementation(({ onCompleted }: MutationOptions) =>
      onCompleted({ createUser: { user: { id: '/users/1' } } })
    )
    const { result } = renderHook(() => usePreferencesStep())

    submitPreferences(result.current.left)

    await waitFor(() => expect(completedEvents()).toHaveLength(1))
    const [, properties] = completedEvents()[0]
    expect(properties).toEqual({
      method: 'password',
      step: 'preferences',
      invitation: 'community',
    })
    expect(JSON.stringify(properties)).not.toMatch(
      /someone@example|Ada|Lovelace|lyon-velo-club/
    )
  })

  it('is not captured when the account creation fails', async () => {
    mocks.createUser.mockImplementation(({ onError }: MutationOptions) =>
      onError(new Error('Network error'))
    )
    const { result } = renderHook(() => usePreferencesStep())

    submitPreferences(result.current.left)

    await waitFor(() =>
      expect(mocks.captureEvent).toHaveBeenCalledWith(
        'registration_failed',
        expect.anything()
      )
    )
    expect(completedEvents()).toHaveLength(0)
  })

  it('is not captured when the sign-in after creation fails', async () => {
    mocks.signinWithPassword.mockRejectedValue(new Error('invalid_grant'))
    mocks.createUser.mockImplementation(({ onCompleted }: MutationOptions) =>
      onCompleted({ createUser: { user: { id: '/users/1' } } })
    )
    const { result } = renderHook(() => usePreferencesStep())

    submitPreferences(result.current.left)

    await waitFor(() => expect(mocks.signinWithPassword).toHaveBeenCalled())
    await Promise.resolve()
    expect(completedEvents()).toHaveLength(0)
    expect(mocks.navigate).not.toHaveBeenCalled()
  })
})
