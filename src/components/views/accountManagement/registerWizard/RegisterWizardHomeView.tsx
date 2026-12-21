import { useLazyQuery } from '@apollo/client/react'
import { getShortLanguage } from '@utils/language'
import { createStore, GlobalState, useStateMachine } from 'little-state-machine'
import { parseAsInteger, useQueryState } from 'nuqs'
import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { WelcomeStep } from '@/components/views/accountManagement/registerWizard/steps/0welcome/WelcomeStep'
import { CredentialsStep } from '@/components/views/accountManagement/registerWizard/steps/1credentials/CredentialsStep'
import { PersonalInformationsStep } from '@/components/views/accountManagement/registerWizard/steps/2personalInformations/PersonalInformationsStep'
import { LocationStep } from '@/components/views/accountManagement/registerWizard/steps/3location/LocationStep'
import { PreferencesStep } from '@/components/views/accountManagement/registerWizard/steps/4preferences/PreferencesStep'
import { CongratulationsStep } from '@/components/views/accountManagement/registerWizard/steps/congratulations/CongratulationsStep'
import { withRouter } from '@/components/views/withRouter'
import {
  StepWizardProvider,
  useStepWizard,
} from '@/components/wizard/StepWizardContext'
import { RegisterWizardHomeView_InvitationDocument } from '@/graphql/api/generated'
import { UserRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

import { GuidedRegisterFlow } from './GuidedRegisterFlow'
import { registerWizardDefaultStore } from './registerWizardDefaultStore'
import {
  clampStepIndex,
  getRegisterWizardMinStep,
} from './registerWizardStepGuards'
import {
  clearRegistrationIntent,
  isGuidedOrganizationIntent,
  parseRegistrationIntent,
  readRegistrationIntent,
  saveRegistrationIntent,
} from './registrationIntent'

createStore(registerWizardDefaultStore)
// Numbered data steps run Welcome(0) → … → Preferences(4). Templates (first
// material) moved to the member profile sub-flow; Congratulations is the legacy
// invited-user product-tour screen, reached only after account creation and not
// counted as a numbered step.
const stepsComponents = [
  WelcomeStep,
  CredentialsStep,
  PersonalInformationsStep,
  LocationStep,
  PreferencesStep,
  CongratulationsStep,
]

export const RegisterWizardHomeInner = ({
  steps,
  minStep = 0,
}: {
  steps: React.ComponentType[]
  minStep?: number
}) => {
  const { currentStep, setTotalSteps } = useStepWizard()

  useEffect(() => {
    // Exclude the Welcome bookend (index 0) and the trailing Congratulations
    // screen from the numbered count, so Preferences reads as the last step.
    setTotalSteps(steps.length - 2)
  }, [setTotalSteps, steps.length])

  // Guard against an out-of-range `?step=` query value (e.g. deep link to a
  // step that no longer exists) and, defensively, against `currentStep` being
  // below `minStep` (e.g. an authenticated user's URL still carrying an old
  // `?step=0`/`?step=1`) — this is computed at render time, before the
  // redirect effect in `RegisterWizardHomeView` even runs, so Welcome/
  // Credentials never render for an authenticated user, not even for a frame.
  const safeIndex = clampStepIndex(currentStep, minStep, steps.length - 1)
  const ActiveStepComponent = steps[safeIndex]

  return <ActiveStepComponent />
}

export const RegisterWizardHomeView = withRouter(() => {
  const { t, i18n } = useTranslation()
  // Step index lives in the URL (`?step=N`) so reloads and browser back/forward
  // restore the wizard position. Coexists with `?i=` and `?token=`.
  const [currentStep, setCurrentStep] = useQueryState(
    'step',
    parseAsInteger.withDefault(0).withOptions({ history: 'push' })
  )
  const [iParam] = useQueryState('i')
  const [typeParam, setTypeParam] = useQueryState('type', {
    history: 'push',
  })
  const [finalizeParam] = useQueryState('finalize')
  const invitationId = iParam ?? undefined
  const autoFinalize = finalizeParam === '1'

  const urlIntent = parseRegistrationIntent(typeParam)
  // Only fall back to sessionStorage intent when `?step` is active or user is returning from SSO,
  // so hitting Browser Back to `/register` cleanly returns to the dispatch screen.
  const storedIntent =
    !invitationId && (currentStep > 0 || autoFinalize)
      ? readRegistrationIntent()
      : null
  const activeIntent = urlIntent ?? storedIntent

  const handleSelectIndividual = () => {
    saveRegistrationIntent('member')
    void setTypeParam('member')
    void setCurrentStep(1)
  }

  const handleClearIntent = () => {
    clearRegistrationIntent()
    void setTypeParam(null)
    void setCurrentStep(0)
  }

  const [invitationFetched, setInvitationFetched] = useState(!invitationId)

  // SSO "option B" onboarding: an already-authenticated user (e.g. minimal
  // account provisioned by Google JIT signup) must complete their profile via
  // this same wizard, but never revisit Welcome/Credentials — the account and
  // its email/password already exist. `minStep` is the floor enforced both on
  // the URL (clamp effect below) and on rendering (`RegisterWizardHomeInner`).
  const auth = useAuth()
  const isAuthenticated = Boolean(auth.user)
  const minStep = getRegisterWizardMinStep(isAuthenticated)

  const updateState = (
    state: GlobalState,
    payload: {
      email: string
      firstname: string
      lastname: string
      invitationId?: string
      invitedLanguage?: string
      invitedNetworkSlug?: string
      invitedNetworkName?: string
      invitedNetworkLogoUrl?: string
      invitedCircleSlug?: string
      invitedCircleName?: string
      invitedCircleLogoUrl?: string
    }
  ) => {
    return {
      ...state,
      ...(payload.invitationId !== undefined && {
        invitationId: payload.invitationId,
      }),
      ...(payload.invitedLanguage !== undefined && {
        invitedLanguage: payload.invitedLanguage,
      }),
      ...(payload.invitedNetworkSlug !== undefined && {
        invitedNetworkSlug: payload.invitedNetworkSlug,
      }),
      ...(payload.invitedNetworkName !== undefined && {
        invitedNetworkName: payload.invitedNetworkName,
      }),
      ...(payload.invitedNetworkLogoUrl !== undefined && {
        invitedNetworkLogoUrl: payload.invitedNetworkLogoUrl,
      }),
      ...(payload.invitedCircleSlug !== undefined && {
        invitedCircleSlug: payload.invitedCircleSlug,
      }),
      ...(payload.invitedCircleName !== undefined && {
        invitedCircleName: payload.invitedCircleName,
      }),
      ...(payload.invitedCircleLogoUrl !== undefined && {
        invitedCircleLogoUrl: payload.invitedCircleLogoUrl,
      }),
      credentials: {
        ...state.credentials,
        email: payload.email,
      },
      personalInformations: {
        ...state.personalInformations,
        firstname: payload.firstname,
        lastname: payload.lastname,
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

  const { actions } = useStateMachine({
    actions: { updateState, updateErrors },
  })

  useEffect(() => {
    // Normalize an out-of-range `?step=` value left in the URL.
    const maxIndex = stepsComponents.length - 1
    setCurrentStep((prev) => (prev > maxIndex ? maxIndex : prev))
  }, [setCurrentStep])

  useEffect(() => {
    // Normalize a `?step=` value below the floor: covers landing on `/register`
    // with no `?step` (defaults to 0), `?step=0` (Welcome) and `?step=1`
    // (Credentials) — all redirected to `minStep` for an authenticated user.
    // Functional update (mirrors the high-clamp effect above) keeps `prev` out
    // of the dependency array, so this only re-runs when `minStep` itself
    // changes (e.g. once `auth.user` resolves), never as a reaction to its own
    // `setCurrentStep` call — no render loop.
    setCurrentStep((prev) => (prev < minStep ? minStep : prev))
  }, [setCurrentStep, minStep])

  // Seed the wizard store from the authenticated profile so
  // `PersonalInformationsStep` doesn't start empty. Runs at most once (guarded
  // by the ref) so it never clobbers values the user has since typed. Skipped
  // when an invitation is present: the invitation-fetch effect below already
  // seeds `credentials`/`personalInformations` from the invitation data, which
  // takes precedence over the authenticated profile in that (rare) overlap.
  // Seed the store from the authenticated profile BEFORE the step forms mount.
  // react-hook-form reads its defaultValues once at mount, so a store update that
  // lands after the form is mounted would leave firstname/lastname blank until a
  // reload. Gating the render on `authProfileSeeded` (see the loader guard below)
  // guarantees the form initializes from the seeded store on the first paint.
  const needsAuthProfileSeed = Boolean(auth.user) && !invitationId
  const [authProfileSeeded, setAuthProfileSeeded] = useState(false)
  useEffect(() => {
    if (!needsAuthProfileSeed || authProfileSeeded || !auth.user) {
      return
    }
    actions.updateState({
      email: auth.user.email,
      firstname: auth.user.firstname ?? '',
      lastname: auth.user.lastname,
    })
    setAuthProfileSeeded(true)
  }, [needsAuthProfileSeed, authProfileSeeded, auth.user, actions])

  const [findInvitation, { loading }] = useLazyQuery(
    RegisterWizardHomeView_InvitationDocument
  )

  useEffect(() => {
    if (!invitationId) {
      return
    }
    let cancelled = false
    void findInvitation({
      variables: {
        id: generatePath(UserRoutes.InvitationsIRI, {
          id: invitationId,
        }),
      },
    })
      .then(async (result) => {
        if (cancelled) {
          return
        }
        const inv = result.data?.invitation
        if (inv) {
          const invitedLanguage = inv.invitedBy?.settings?.language
          const normalizedInvitedLanguage = invitedLanguage
            ? getShortLanguage(invitedLanguage)
            : undefined
          if (
            normalizedInvitedLanguage &&
            normalizedInvitedLanguage !== i18n.language
          ) {
            try {
              await i18n.changeLanguage(normalizedInvitedLanguage)
            } catch {
              // Keep current language if invitation language cannot be applied.
            }
          }

          actions.updateState({
            email: inv.email,
            firstname: inv.firstname ?? '',
            lastname: inv.lastname ?? '',
            invitationId: inv.id,
            invitedLanguage: normalizedInvitedLanguage,
            invitedNetworkSlug: inv.network?.slug ?? undefined,
            invitedNetworkName: inv.network?.name ?? undefined,
            invitedNetworkLogoUrl:
              inv.network?.squareIcon?.contentUrl ?? undefined,
            invitedCircleSlug: inv.circle?.slug ?? undefined,
            invitedCircleName: inv.circle?.name ?? undefined,
            invitedCircleLogoUrl: inv.circle?.logo?.contentUrl ?? undefined,
          })
        }
        setInvitationFetched(true)
      })
      .catch(() => {
        if (cancelled) {
          return
        }
        setInvitationFetched(true)
      })
    return () => {
      cancelled = true
    }
  }, [invitationId, findInvitation, actions, i18n])

  // Hold rendering until auth has resolved: while `auth.loading` is true, an
  // authenticated user still reads as unauthenticated (`auth.user` is null), so
  // `minStep` would be 0 and a stale `?step=1` could briefly render the real
  // credentials form. Gating here keeps Welcome/Credentials from ever rendering
  // for an authenticated user, not just "not for a frame".
  if (
    auth.loading ||
    loading ||
    !invitationFetched ||
    (needsAuthProfileSeed && !authProfileSeeded)
  ) {
    return <FullScreenLoader />
  }

  const showGuidedFlow =
    !invitationId &&
    (autoFinalize ||
      isGuidedOrganizationIntent(activeIntent) ||
      (!isAuthenticated && !activeIntent && currentStep === 0))

  if (showGuidedFlow) {
    return (
      <>
        <Meta title={t('register.meta.title')} />
        <GuidedRegisterFlow
          initialIntent={activeIntent}
          autoFinalize={autoFinalize}
          onSelectIndividual={handleSelectIndividual}
          onResetIntent={handleClearIntent}
        />
      </>
    )
  }

  return (
    <>
      <Meta title={t('register.meta.title')} />
      <StepWizardProvider
        currentStep={currentStep}
        setCurrentStep={setCurrentStep}
        minStep={minStep}
      >
        <RegisterWizardHomeInner steps={stepsComponents} minStep={minStep} />
      </StepWizardProvider>
    </>
  )
})
