import { useApolloClient, useMutation } from '@apollo/client/react'
import { GlobalState } from 'little-state-machine'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { refetchActiveApolloQueries } from '@/apollo/refetchActiveQueries'
import { readLastLoginMethod } from '@/auth/lastLoginMethod'
import { useAuth } from '@/auth/useAuth'
import { RegisterWizardPreferencesFormData } from '@/components/views/accountManagement/registerWizard/RegisterWizardHomeView.types'
import {
  buildRegistrationCompletedProperties,
  REGISTRATION_COMPLETED_EVENT,
} from '@/components/views/accountManagement/registerWizard/registrationCompletedEvent'
import { buildUpdateUserInput } from '@/components/views/accountManagement/registerWizard/steps/4preferences/buildUpdateUserInput'
import { UpdateUserDocument } from '@/graphql/api/generated'
import { useTracking } from '@/hooks/useTracking'
import { useDestinationApresInscription } from '@/nosCommuns/retourApresInscription'
import { useNavigate } from '@/routing'
import { useAddFromTemplatesStore } from '@/stores/addFromTemplatesStore'

import { getFirstErrorStep, getViolationsMap } from '../../errorMapper'

interface UseUpdateUserOnboardingSubmitArgs {
  state: GlobalState
  currentStep: number
  setCurrentStep: (step: number) => void
  clearStore: () => void
  updateErrors: (errors: Record<string, string> | undefined) => void
}

/**
 * Authenticated ("update") branch of the final wizard step. Instead of
 * creating a new account, it updates the already-signed-in user and marks
 * onboarding complete server-side. Used for SSO JIT-provisioned accounts that
 * must complete their profile after login (see `OnboardingRedirectGate`).
 *
 * Unlike the unauthenticated create-mode branch, it must NOT run
 * `signinWithPassword` (the user already has a session) and must NOT send
 * `password`/`email`/`token`/`invitationId`/`templateIds` — those are
 * create-only fields/side effects intentionally not replayed here.
 */
export const useUpdateUserOnboardingSubmit = ({
  state,
  currentStep,
  setCurrentStep,
  clearStore,
  updateErrors,
}: UseUpdateUserOnboardingSubmitArgs) => {
  const auth = useAuth()
  const client = useApolloClient()
  const navigate = useNavigate()
  const destinationApresInscription = useDestinationApresInscription()
  const { t, i18n } = useTranslation()
  const { captureException, captureEvent } = useTracking()
  const { clearSelection } = useAddFromTemplatesStore()
  const [updateUser, { loading }] = useMutation(UpdateUserDocument, {
    update() {
      refetchActiveApolloQueries(client)
    },
  })

  const submit = (data: RegisterWizardPreferencesFormData) => {
    if (!auth.user) {
      return
    }

    // An SSO sign-up: the account was provisioned by the API on the first sign-in, and this
    // submit is when its owner finishes the sign-up. The OIDC callback has just recorded the
    // provider on this browser; any other method (an account created for someone, who then
    // signs in with a password) is not a sign-up.
    const lastLoginMethod = readLastLoginMethod()
    const ssoSignupAlias =
      auth.user.onboardingCompletedAt == null && lastLoginMethod?.type === 'sso'
        ? lastLoginMethod.idpAlias
        : null

    updateUser({
      variables: {
        input: buildUpdateUserInput(state, data, auth.user, i18n.language),
      },
      onCompleted: (r) => {
        const updatedUser = r.updateUser?.user
        if (!updatedUser) {
          return
        }

        // Refresh the auth context with the completed profile:
        // `onboardingCompletedAt` is now non-null, so `OnboardingRedirectGate`
        // stops redirecting here on the next render.
        auth.signin(updatedUser)

        if (ssoSignupAlias) {
          captureEvent(
            REGISTRATION_COMPLETED_EVENT,
            buildRegistrationCompletedProperties(`sso_${ssoSignupAlias}`, state)
          )
        }

        document.body.scrollTop = 0
        document.documentElement.scrollTop = 0
        toast.success(t('toasts:accountManagement.my.profile.update.success'))

        const invitedContext = Boolean(
          state.invitedNetworkSlug || state.invitedCircleSlug
        )

        if (invitedContext) {
          // Keep the wizard store intact: CongratulationsStep reads the
          // invited slugs (network/circle) to drive the product tour.
          setCurrentStep(currentStep + 1)
        } else {
          clearStore()
          clearSelection()
          navigate(destinationApresInscription)
        }
      },
      onError: (error) => {
        console.error('[RegisterWizard:Preferences] updateUser onError', error)
        captureException(error)
        captureEvent('onboarding_completion_failed', {
          error: error.message,
          step: 'preferences',
        })

        const newErrors = getViolationsMap(error)

        if (Object.keys(newErrors).length > 0) {
          updateErrors(newErrors)

          const targetStep = getFirstErrorStep(newErrors)
          if (targetStep !== null) {
            setTimeout(() => {
              setCurrentStep(targetStep)
            }, 100)
          }
        }

        const firstError = Object.values(newErrors)[0]
        toast.error(
          firstError || t('register.wizard.templates.error.updateProfile')
        )
      },
    })
  }

  return { submit, loading }
}
