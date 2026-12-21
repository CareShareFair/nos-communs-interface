'use client'

import { useMutation } from '@apollo/client/react'
import { Center, Spinner, Stack, Text } from '@chakra-ui/react'
import { parseAsString, useQueryState } from 'nuqs'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'
import { StepperDiptychLayout } from '@/components/templates/StepperDiptychLayout'
import {
  StepWizardProvider,
  useStepWizard,
} from '@/components/wizard/StepWizardContext'
import { UpdateUserDocument } from '@/graphql/api/generated'

import { GuidedAudienceStep } from './GuidedAudienceStep'
import { GuidedBuildStep } from './GuidedBuildStep'
import { GuidedFinalizeAccountStep } from './GuidedFinalizeAccountStep'
import { GuidedOnboardingPreview } from './GuidedOnboardingPreview'
import {
  clearOnboardingDraft,
  createInitialDraft,
  draftFromUrlIntent,
  isDraftReadyToFinalize,
  type OnboardingAudience,
  type OnboardingDraft,
  readOnboardingDraft,
  saveOnboardingDraft,
} from './onboardingDraft'
import type { RegistrationIntent } from './registrationIntent'
import { useProvisionOnboardingDraft } from './useProvisionOnboardingDraft'

interface GuidedRegisterFlowProps {
  initialIntent: RegistrationIntent | null
  autoFinalize?: boolean
  onSelectIndividual: () => void
  onResetIntent: () => void
}

const TOTAL_STEPS = 3

const GuidedRegisterFlowContent = ({
  step,
  draft,
  hoveredAudience,
  provisioning,
  statusLabel,
  onSelectAudience,
  onHoverAudience,
  onDraftChange,
  onBackToAudience,
  onGoToFinalize,
  onBackToBuild,
  onAuthenticated,
}: {
  step: 1 | 2 | 3
  draft: OnboardingDraft | null
  hoveredAudience: OnboardingAudience | null
  provisioning: boolean
  statusLabel: string | null
  onSelectAudience: (audience: OnboardingAudience) => void
  onHoverAudience: (audience: OnboardingAudience | null) => void
  onDraftChange: (next: OnboardingDraft) => void
  onBackToAudience: () => void
  onGoToFinalize: () => void
  onBackToBuild: () => void
  onAuthenticated: () => void
}) => {
  const { t } = useTranslation()
  const { setTotalSteps } = useStepWizard()

  useEffect(() => {
    setTotalSteps(TOTAL_STEPS)
  }, [setTotalSteps])

  const getHeadingCopy = () => {
    if (step === 1) {
      return {
        title: t('register.guidedFlow.audience.title'),
        description: t('register.guidedFlow.audience.description'),
      }
    }
    if (step === 2 && draft) {
      if (draft.audience === 'local_authority') {
        return {
          title: t('register.guidedFlow.build.localAuthorityTitle'),
          description: t('register.guidedFlow.build.localAuthorityDescription'),
        }
      }
      return {
        title:
          draft.mode === 'network'
            ? t('register.guidedFlow.build.networkTitle')
            : t('register.guidedFlow.build.communityTitle'),
        description:
          draft.mode === 'network'
            ? t('register.guidedFlow.build.networkDescription')
            : t('register.guidedFlow.build.communityDescription'),
      }
    }
    const name = draft?.name.trim() || ''
    return {
      title: t('register.guidedFlow.finalize.title', { name }),
      description: t('register.guidedFlow.finalize.description'),
    }
  }

  const { title, description } = getHeadingCopy()

  const leftElement =
    step === 1 ? (
      <GuidedAudienceStep
        onSelect={onSelectAudience}
        onHover={onHoverAudience}
      />
    ) : step === 2 && draft ? (
      <GuidedBuildStep
        draft={draft}
        onChange={onDraftChange}
        onBack={onBackToAudience}
        onNext={onGoToFinalize}
      />
    ) : draft ? (
      <GuidedFinalizeAccountStep
        draft={draft}
        provisioning={provisioning}
        statusLabel={statusLabel}
        onBack={onBackToBuild}
        onAuthenticated={onAuthenticated}
      />
    ) : null

  return (
    <StepperDiptychLayout
      title={title}
      description={description}
      shellGradient
      // Nos Communs : un seul fond, aux couleurs du site, quel que soit le parcours.
      shellGradientVariant="green"
      rightContentAlignment="center"
      leftElement={leftElement}
      rightElement={
        <GuidedOnboardingPreview
          draft={step === 1 ? null : draft}
          hoveredAudience={hoveredAudience}
        />
      }
    />
  )
}

/**
 * Question-guided, build-before-signup registration flow:
 * 1. Quick audience question ("Vous êtes ici pour…")
 * 2. Build the network (collectivity + communes + services) or community with live graph preview
 * 3. Create account OR sign in (or auto-provision after SSO redirect)
 */
export const GuidedRegisterFlow = ({
  initialIntent,
  autoFinalize = false,
  onSelectIndividual,
  onResetIntent,
}: GuidedRegisterFlowProps) => {
  const { t } = useTranslation()
  const auth = useAuth()
  const { provision, provisioning, statusLabel } = useProvisionOnboardingDraft()
  const [updateUser] = useMutation(UpdateUserDocument)

  const [stageParam, setStageParam] = useQueryState(
    'stage',
    parseAsString.withOptions({ history: 'push' })
  )

  const [draft, setDraft] = useState<OnboardingDraft | null>(() => {
    const stored = readOnboardingDraft()
    if (
      stored &&
      (autoFinalize || stageParam === 'build' || stageParam === 'account')
    ) {
      return stored
    }
    return draftFromUrlIntent(initialIntent)
  })

  // Derive step from URL `?stage=` so Browser Back / Forward navigates cleanly across steps.
  const step: 1 | 2 | 3 = (() => {
    if (autoFinalize && draft && isDraftReadyToFinalize(draft)) return 3
    if (stageParam === 'account' && draft && isDraftReadyToFinalize(draft)) {
      return 3
    }
    if (stageParam === 'build' && draft) return 2
    if (!stageParam && draftFromUrlIntent(initialIntent) && draft) return 2
    return 1
  })()

  const setStep = useCallback(
    (next: 1 | 2 | 3) => {
      if (next === 1) {
        void setStageParam(null)
      } else if (next === 2) {
        void setStageParam('build')
      } else {
        void setStageParam('account')
      }
    },
    [setStageParam]
  )

  const [hoveredAudience, setHoveredAudience] =
    useState<OnboardingAudience | null>(null)
  const autoProvisionStartedRef = useRef(false)

  const handleDraftChange = useCallback((next: OnboardingDraft) => {
    setDraft(next)
    saveOnboardingDraft(next)
  }, [])

  const handleSelectAudience = useCallback(
    (audience: OnboardingAudience) => {
      if (audience === 'individual') {
        clearOnboardingDraft()
        onSelectIndividual()
        return
      }
      const nextDraft = createInitialDraft(audience)
      setDraft(nextDraft)
      saveOnboardingDraft(nextDraft)
      void setStageParam('build')
    },
    [onSelectIndividual, setStageParam]
  )

  const handleBackToAudience = useCallback(() => {
    clearOnboardingDraft()
    setDraft(null)
    onResetIntent()
    void setStageParam(null)
  }, [onResetIntent, setStageParam])

  const finalizeAndProvision = useCallback(async () => {
    if (!draft || !isDraftReadyToFinalize(draft)) return

    // If the user just signed in via SSO JIT, silently mark onboarding complete first.
    if (auth.user && auth.user.onboardingCompletedAt == null) {
      try {
        const res = await updateUser({
          variables: {
            input: {
              id: auth.user.id,
              completeOnboarding: true,
            },
          },
        })
        const updated = res.data?.updateUser?.user
        if (updated) {
          auth.signin(updated)
        }
      } catch (error) {
        console.error(
          '[GuidedRegisterFlow] SSO onboarding completion failed',
          error
        )
      }
    }

    await provision(draft)
  }, [auth, draft, provision, updateUser])

  // Auto-provision right after returning from an SSO redirect (?finalize=1).
  useEffect(() => {
    if (
      !autoFinalize ||
      !auth.user ||
      !draft ||
      !isDraftReadyToFinalize(draft) ||
      autoProvisionStartedRef.current
    ) {
      return
    }
    autoProvisionStartedRef.current = true
    void finalizeAndProvision()
  }, [autoFinalize, auth.user, draft, finalizeAndProvision])

  if (autoFinalize && auth.user && provisioning) {
    return (
      <Center minH="60vh">
        <Stack align="center" gap="4">
          <Spinner size="lg" />
          <Text textStyle="md" fontWeight="medium">
            {statusLabel ??
              t('register.guidedFlow.provisioning.creatingNetwork')}
          </Text>
        </Stack>
      </Center>
    )
  }

  return (
    <StepWizardProvider
      currentStep={step}
      setCurrentStep={(next) => {
        if (next === 1 || next === 2 || next === 3) {
          setStep(next)
        }
      }}
      minStep={1}
    >
      <GuidedRegisterFlowContent
        step={step}
        draft={draft}
        hoveredAudience={hoveredAudience}
        provisioning={provisioning}
        statusLabel={statusLabel}
        onSelectAudience={handleSelectAudience}
        onHoverAudience={setHoveredAudience}
        onDraftChange={handleDraftChange}
        onBackToAudience={handleBackToAudience}
        onGoToFinalize={() => setStep(3)}
        onBackToBuild={() => setStep(2)}
        onAuthenticated={() => void finalizeAndProvision()}
      />
    </StepWizardProvider>
  )
}
