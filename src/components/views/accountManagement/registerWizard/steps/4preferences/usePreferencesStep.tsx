import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { useMutation } from '@apollo/client/react'
import { base64ToFile } from '@utils/image'
import { getShortLanguage } from '@utils/language'
import { randomTrans } from '@utils/random'
import { GlobalState, useStateMachine } from 'little-state-machine'
import { useQueryState } from 'nuqs'
import { useEffect } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import { useColorMode } from '@/components/ui/color-mode'
import { registerWizardDefaultStore } from '@/components/views/accountManagement/registerWizard/registerWizardDefaultStore'
import { RegisterWizardPreferencesFormData } from '@/components/views/accountManagement/registerWizard/RegisterWizardHomeView.types'
import {
  buildRegistrationCompletedProperties,
  REGISTRATION_COMPLETED_EVENT,
} from '@/components/views/accountManagement/registerWizard/registrationCompletedEvent'
import { PreferencesForm } from '@/components/views/accountManagement/registerWizard/steps/4preferences/PreferencesForm'
import { PreferencesPreview } from '@/components/views/accountManagement/registerWizard/steps/4preferences/preferencesPreview'
import { useUpdateUserOnboardingSubmit } from '@/components/views/accountManagement/registerWizard/steps/4preferences/useUpdateUserOnboardingSubmit'
import { useStepWizard } from '@/components/wizard/StepWizardContext'
import {
  CommunicationMode,
  RegisterWizardHomeViewDocument,
} from '@/graphql/api/generated'
import { useTracking } from '@/hooks/useTracking'
import { useDestinationApresInscription } from '@/nosCommuns/retourApresInscription'
import { useNavigate } from '@/routing'
import { useAddFromTemplatesStore } from '@/stores/addFromTemplatesStore'

import {
  FIELD_TO_STEP,
  getFirstErrorStep,
  getViolationsMap,
} from '../../errorMapper'

const META = () => {
  const { t } = useTranslation()

  return {
    title: t('register.wizard.preferences.title'),
    description: t('register.wizard.preferences.description'),
  }
}

export const usePreferencesStep = () => {
  const { currentStep, setCurrentStep } = useStepWizard()
  const { captureException, captureEvent } = useTracking()
  const { colorMode, setColorMode } = useColorMode()
  const { t, i18n } = useTranslation()
  const auth = useAuth()
  const navigate = useNavigate()
  const destinationApresInscription = useDestinationApresInscription()
  const { clearSelection } = useAddFromTemplatesStore()
  const [tokenParam] = useQueryState('token')
  const token = tokenParam ?? undefined
  const updatePreferences = (
    previousState: GlobalState,
    payload: RegisterWizardPreferencesFormData
  ) => {
    return {
      ...previousState,
      preferences: {
        ...previousState.preferences,
        ...payload,
      },
    }
  }
  const updateErrors = (
    state: GlobalState,
    payload: Record<string, string> | undefined
  ) => {
    return {
      ...state,
      errors: payload,
    }
  }
  const clearAction = () => {
    return registerWizardDefaultStore
  }
  const { actions, state } = useStateMachine({
    actions: { updatePreferences, updateErrors, clearAction },
  })
  const [createUser, { loading: isCreating }] = useMutation(
    RegisterWizardHomeViewDocument
  )
  const { submit: submitUpdateUser, loading: isUpdating } =
    useUpdateUserOnboardingSubmit({
      state,
      currentStep,
      setCurrentStep,
      clearStore: actions.clearAction,
      updateErrors: actions.updateErrors,
    })
  const isSubmitting = isCreating || isUpdating
  const methods = useForm<RegisterWizardPreferencesFormData>({
    defaultValues: state.preferences,
  })
  const { watch, setError } = methods
  const watchedData = watch()

  useEffect(() => {
    if (state.errors) {
      Object.entries(state.errors).forEach(([field, message]) => {
        if (FIELD_TO_STEP[field] === 4) {
          setError(field as any, { type: 'manual', message })
        }
      })
    }
  }, [state.errors, setError])

  useEffect(() => {
    // @ts-expect-error
    if (colorMode === watchedData.themeMode) {
      return
    }
    // @ts-expect-error
    setColorMode(watchedData.themeMode.toLowerCase())
  }, [colorMode, setColorMode, watchedData.themeMode])

  const onSubmit = (data: RegisterWizardPreferencesFormData) => {
    if (isSubmitting) {
      return
    }

    actions.updatePreferences(data)
    actions.updateErrors(undefined)

    // SSO "option B" onboarding: an already-authenticated user (e.g. a Google
    // JIT-provisioned account) completes their profile via this same wizard,
    // but the account already exists — update it instead of creating a new
    // one, and skip the create-mode auto-login below.
    if (auth.user) {
      submitUpdateUser(data)
      return
    }

    // Account is now created at the end of the Preferences step for ALL users
    // (no longer at the Templates step). First material + community discovery
    // moved to the post-account "member" profile sub-flow.
    const { avatar, ...personalInformations } = state.personalInformations
    const { abbreviatedName, ...preferences } = {
      ...state.preferences,
      ...data,
    }
    const { address: streetAddress, ...location } = state.location

    createUser({
      variables: {
        input: {
          ...state.credentials,
          ...personalInformations,
          ...location,
          streetAddress,
          settings: {
            ...preferences,
            preferedCommunicationMode:
              preferences.preferedCommunicationMode ?? CommunicationMode.Email,
            useAbbreviatedName: abbreviatedName,
            language: state.invitedLanguage ?? getShortLanguage(i18n.language),
            currencySymbol: '€',
          },
          avatar: avatar ? base64ToFile(avatar) : undefined,
          token,
          invitationId: state.invitationId ?? undefined,
          templateIds: [],
        },
      },
      onCompleted: (r) => {
        const createdUser = r.createUser?.user
        if (createdUser) {
          const invitedContext = Boolean(
            state.invitedNetworkSlug || state.invitedCircleSlug
          )

          const onSuccess = async () => {
            const loginEmail = state.credentials.email.trim()
            const loginPassword = state.credentials.password

            if (loginEmail !== '' && loginPassword !== '') {
              await auth.signinWithPassword(loginEmail, loginPassword)
            }

            // After sign-in, so PostHog files the conversion under the new person.
            captureEvent(
              REGISTRATION_COMPLETED_EVENT,
              buildRegistrationCompletedProperties('password', state)
            )

            document.body.scrollTop = 0
            document.documentElement.scrollTop = 0
            toast.success(
              randomTrans(t, 'register.toast.success', 4, {
                user: createdUser,
              })
            )

            if (invitedContext) {
              // Keep the wizard store intact: CongratulationsStep reads the
              // invited slugs (network/circle) to drive the product tour.
              // setCurrentStep bypasses the bound that next() enforces.
              setCurrentStep(currentStep + 1)
            } else {
              // Wipe credentials/password from memory, then land in the app —
              // the global ProfileOnboardingGate forces the profile dialog.
              actions.clearAction()
              clearSelection()
              navigate(destinationApresInscription)
            }
          }

          void onSuccess().catch(() => {
            toast.error(t('register.wizard.templates.error.createUser'))
          })
        }
      },
      onError: (error) => {
        console.error('[RegisterWizard:Preferences] createUser onError', error)
        captureException(error)

        const newErrors = getViolationsMap(error)

        // What went wrong, never what was typed: the form holds the person's email, name and
        // address, which must not reach PostHog.
        captureEvent('registration_failed', {
          step: 'preferences',
          error_name: error.name,
          graphql_error_count: CombinedGraphQLErrors.is(error)
            ? error.errors.length
            : 0,
          invalid_fields: Object.keys(newErrors).join(','),
        })

        if (Object.keys(newErrors).length > 0) {
          actions.updateErrors(newErrors)

          const targetStep = getFirstErrorStep(newErrors)
          if (targetStep !== null) {
            setTimeout(() => {
              setCurrentStep(targetStep)
            }, 100)
          }
        }

        const firstError = Object.values(newErrors)[0]
        toast.error(
          firstError || t('register.wizard.templates.error.createUser')
        )
      },
    })
  }

  return {
    ...META(),
    right: (
      <FormProvider {...methods}>
        <PreferencesPreview />
      </FormProvider>
    ),
    left: (
      <FormProvider {...methods}>
        <PreferencesForm onSubmit={onSubmit} />
      </FormProvider>
    ),
  }
}
