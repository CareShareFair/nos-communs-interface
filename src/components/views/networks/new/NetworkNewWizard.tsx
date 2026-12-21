'use client'

import { useMutation } from '@apollo/client/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { Meta } from '@/components/atoms/Meta/Meta'
import { getRandomNetworkColor } from '@/components/molecules/Form/Networks/networkColorPalette'
import type { NetworkPlanIntent } from '@/components/views/accountManagement/registerWizard/registrationIntent'
import { useNetworkTerritoryInput } from '@/components/views/networks/my/settings/territory/useNetworkTerritoryInput'
import {
  StepWizardProvider,
  useStepWizard,
} from '@/components/wizard/StepWizardContext'
import { OrganizationKind } from '@/domain/network/organizationKind'
import {
  NetworkNewWizard_CreateNetworkDocument,
  NetworkNewWizard_RequestCircleJoinDocument,
  NetworkNewWizard_UpdateNetworkDocument,
  NewCommunityDocument,
  UpdateNetworkOrganizationKindDocument,
} from '@/graphql/api/generated'
import {
  type CreationSource,
  useCreationFunnelTracking,
} from '@/hooks/useCreationFunnelTracking'
import { useSwitchContext } from '@/hooks/useSwitchContext'
import {
  NETWORK_MEMBERS_WELCOME_TOUR_ID,
  PRODUCT_TOUR_QUERY_PARAM,
} from '@/productTour/tourIds'
import { serializeProductTourUrl } from '@/productTour/tourSearchParams'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate } from '@/routing'
import { bookingSuccessConfettiPreset } from '@/utils/confetti/bookingSuccessConfettiPreset'
import { fireViewportConfettiNearToastStack } from '@/utils/confetti/viewportConfetti'

import { NetworkNewWizardCompositionStep } from './NetworkNewWizardCompositionStep'
import { NetworkNewWizardGeneralStep } from './NetworkNewWizardGeneralStep'
import { NetworkWizardNavProvider } from './NetworkWizardNavContext'
import {
  defaultNetworkWizardValues,
  type NetworkWizardFormValues,
} from './networkWizardTypes'

const STEP_COUNT = 2

/** 0-based index for react-hook-form trigger groups */
const STEP_FIELD_GROUPS: (keyof NetworkWizardFormValues)[][] = [['name'], []]

const STEP_NAMES = ['general', 'composition'] as const

/** The network already created by an earlier attempt, so that "launch" again does not create a second one. */
type CreatedNetwork = { id: string; slug: string; name: string }

const WIZARD_STEP_COMPONENTS = [
  NetworkNewWizardGeneralStep,
  NetworkNewWizardCompositionStep,
]

const NetworkNewWizardInner = () => {
  const { currentStep, setTotalSteps } = useStepWizard()

  useEffect(() => {
    setTotalSteps(STEP_COUNT)
  }, [setTotalSteps])

  const ActiveStep = WIZARD_STEP_COMPONENTS[currentStep - 1]
  return ActiveStep ? <ActiveStep /> : null
}

export const NetworkNewWizard = ({
  onCompleted,
  source = 'page',
  planIntent,
}: {
  /** Fired after the network is created (before navigation), e.g. to release the onboarding gate. */
  onCompleted?: () => void
  /** Where the wizard was opened from, for the creation funnel. */
  source?: CreationSource
  /** Plan selected on the marketing site (`network` or `signature`). */
  planIntent?: NetworkPlanIntent
} = {}) => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [currentStep, setCurrentStep] = useState(1)
  const [submitting, setSubmitting] = useState(false)
  const funnel = useCreationFunnelTracking('network_creation', {
    source,
    stepNames: STEP_NAMES,
    currentStep: currentStep - 1,
  })
  // Survives a failed attempt: the network exists from then on, and so do the links already made.
  const createdNetwork = useRef<CreatedNetwork | null>(null)
  const organizationKindSaved = useRef(false)
  const createdPendingKeys = useRef(new Set<string>())
  const createdCircleIdByKey = useRef(new Map<string, string>())
  const joinRequested = useRef(new Set<string>())
  const territory = useNetworkTerritoryInput(null)

  const methods = useForm<NetworkWizardFormValues>({
    defaultValues: defaultNetworkWizardValues,
  })
  const { trigger, handleSubmit, getValues, setValue } = methods

  // Seed the optional primary color with a random on-brand value. Done in an
  // effect (not in defaultValues) so the server and client renders match.
  useEffect(() => {
    if (!getValues('primaryColor')) {
      setValue('primaryColor', getRandomNetworkColor())
    }
  }, [getValues, setValue])

  const [createNetwork] = useMutation(NetworkNewWizard_CreateNetworkDocument)
  const [updateNetwork] = useMutation(NetworkNewWizard_UpdateNetworkDocument)
  const [updateOrganizationKind] = useMutation(
    UpdateNetworkOrganizationKindDocument
  )
  const [createCommunity] = useMutation(NewCommunityDocument)
  const [requestJoin] = useMutation(NetworkNewWizard_RequestCircleJoinDocument)
  const { switchContext } = useSwitchContext()

  const onFinalSubmit = useCallback(
    async (values: NetworkWizardFormValues) => {
      setSubmitting(true)
      const counts = {
        has_logo: Boolean(values.logo),
        has_location: Boolean(values.address),
        managed_count: values.managedCircleIris.length,
        external_count: values.externalCircles.length,
      }
      funnel.submitted({ ...counts, retry: createdNetwork.current !== null })
      let stage = 'create'
      try {
        const network: CreatedNetwork =
          createdNetwork.current ??
          (await createNetwork({
            variables: {
              input: {
                name: values.name,
                description: values.description || undefined,
                address: values.address || undefined,
                latitude: values.latitude || undefined,
                longitude: values.longitude || undefined,
                explicitLocationLabel:
                  values.explicitLocationLabel || undefined,
                shareMaterialsWithAllNetworkCommunitiesByDefault:
                  values.shareMaterialsWithAllNetworkCommunitiesByDefault,
                logo: values.logo instanceof File ? values.logo : undefined,
                primaryColor: values.primaryColor || undefined,
              },
            },
          }).then((res) => {
            const created = res.data?.createNetwork?.network
            if (!created?.id || !created.slug) {
              throw new Error('missing network')
            }
            return { id: created.id, slug: created.slug, name: created.name }
          }))
        createdNetwork.current = network

        if (values.organizationKind && !organizationKindSaved.current) {
          stage = 'organization_kind'
          const isLocalAuthority =
            values.organizationKind === OrganizationKind.LocalAuthority
          const territoryPayload = isLocalAuthority ? territory.submit() : {}
          if (territoryPayload) {
            await updateOrganizationKind({
              variables: {
                input: {
                  id: network.id,
                  organizationKind: values.organizationKind,
                  ...territoryPayload,
                },
              },
            })
            organizationKindSaved.current = true
          }
        }

        stage = 'attach_communities'
        if (values.managedCircleIris.length > 0) {
          await updateNetwork({
            variables: {
              input: {
                id: network.id,
                circles: values.managedCircleIris,
              },
            },
          })
        }

        // Batch-create selected child collectivities & mutualised services in chunks of 5.
        const pendingChildrenToCreate = (
          values.pendingChildCollectivities ?? []
        ).filter((item) => !createdPendingKeys.current.has(item.key))
        const pendingServicesToCreate = (
          values.pendingMutualisedServices ?? []
        ).filter((item) => !createdPendingKeys.current.has(item.key))

        if (pendingChildrenToCreate.length > 0) {
          stage = 'create_child_collectivities'
          const BATCH_SIZE = 5
          const maxDepth = pendingChildrenToCreate.reduce(
            (acc, c) => Math.max(acc, c.depth ?? 1),
            1
          )
          for (let level = 1; level <= maxDepth; level += 1) {
            const levelItems = pendingChildrenToCreate.filter(
              (c) => (c.depth ?? 1) === level
            )
            for (let i = 0; i < levelItems.length; i += BATCH_SIZE) {
              const batch = levelItems.slice(i, i + BATCH_SIZE)
              await Promise.all(
                batch.map(async (child) => {
                  const isLocalWithTerritory = Boolean(
                    child.siren || child.population != null
                  )
                  const parentIri = child.parentKey
                    ? createdCircleIdByKey.current.get(child.parentKey)
                    : undefined
                  const res = await createCommunity({
                    variables: {
                      input: {
                        name: child.name,
                        type: isLocalWithTerritory ? 'local_authority' : 'other',
                        ...(!isLocalWithTerritory && {
                          customTypeLabel: child.kindLabel,
                        }),
                        ...(child.siren && { siren: child.siren }),
                        ...(!child.siren &&
                          child.population != null && {
                            declaredTerritoryName: child.name,
                            declaredPopulation: child.population,
                          }),
                        address: child.address || undefined,
                        latitude: child.latitude || undefined,
                        longitude: child.longitude || undefined,
                        explicitLocationLabel: child.address || undefined,
                        indexable: true,
                        networks: [network.id],
                        ...(parentIri ? { parents: [parentIri] } : {}),
                      } as any,
                    },
                  })
                  const createdId = res.data?.createCircle?.circle?.id
                  if (createdId) {
                    createdCircleIdByKey.current.set(child.key, createdId)
                  }
                  createdPendingKeys.current.add(child.key)
                })
              )
            }
          }
        }

        if (pendingServicesToCreate.length > 0) {
          stage = 'create_mutualised_services'
          const BATCH_SIZE = 5
          for (let i = 0; i < pendingServicesToCreate.length; i += BATCH_SIZE) {
            const batch = pendingServicesToCreate.slice(i, i + BATCH_SIZE)
            await Promise.all(
              batch.map(async (service) => {
                await createCommunity({
                  variables: {
                    input: {
                      name: service.name,
                      type: 'public_service',
                      address: values.address || undefined,
                      latitude: values.latitude || undefined,
                      longitude: values.longitude || undefined,
                      explicitLocationLabel:
                        values.explicitLocationLabel || undefined,
                      // Nos Communs (chantier 4) : `indexable: false` veut désormais dire « invisible aux non-membres ».
                      indexable: true,
                      networks: [network.id],
                    } as any,
                  },
                })
                createdPendingKeys.current.add(service.key)
              })
            )
          }
        }

        stage = 'join_requests'
        const externalOnly = values.externalCircles.filter(
          (c) =>
            !values.managedCircleIris.includes(c.id) &&
            !joinRequested.current.has(c.id)
        )
        for (const c of externalOnly) {
          await requestJoin({
            variables: {
              input: {
                network: network.id,
                circle: c.id,
              },
            },
          })
          joinRequested.current.add(c.id)
        }

        // Switch JWT / app context to this network before opening `/n/...` so RequireAuth does not
        // show the "switch to network context" dialog (same as confirming that dialog manually).
        stage = 'switch_context'
        try {
          await switchContext(network.id, network.name)
        } catch {
          // useSwitchContext shows its own toast.
          funnel.failed(stage, 'switch_context_error', counts)
          setSubmitting(false)
          return
        }

        fireViewportConfettiNearToastStack(bookingSuccessConfettiPreset)
        toast.success(t('toasts:networks.wizard.success'))
        funnel.completed(counts)
        onCompleted?.()
        if (source === 'onboarding') {
          const params = new URLSearchParams({ created: '1' })
          if (planIntent === 'signature') {
            params.set('plan', 'signature')
          }
          navigate(
            `${generatePath(NetworksRoutes.Dashboard, { slug: network.slug })}?${params.toString()}`
          )
        } else {
          navigate(
            serializeProductTourUrl(
              generatePath(NetworksRoutes.Members, { slug: network.slug }),
              { [PRODUCT_TOUR_QUERY_PARAM]: NETWORK_MEMBERS_WELCOME_TOUR_ID }
            )
          )
        }
      } catch (error) {
        toast.error(t('toasts:networks.wizard.error'))
        funnel.failed(
          stage,
          error instanceof Error ? error.name : 'unknown',
          counts
        )
      } finally {
        setSubmitting(false)
      }
    },
    [
      createCommunity,
      createNetwork,
      funnel,
      navigate,
      onCompleted,
      planIntent,
      requestJoin,
      source,
      switchContext,
      t,
      territory,
      updateNetwork,
      updateOrganizationKind,
    ]
  )

  const goNext = useCallback(async () => {
    const stepIndex = currentStep - 1
    const fields = STEP_FIELD_GROUPS[stepIndex] ?? []
    if (fields.length > 0) {
      const ok = await trigger(fields, { shouldFocus: true })
      if (!ok) {
        funnel.stepBlocked(fields)
        return
      }
    }
    if (
      stepIndex === 0 &&
      getValues('organizationKind') === OrganizationKind.LocalAuthority
    ) {
      if (!territory.submit()) {
        funnel.stepBlocked(['organizationKind'])
        return
      }
    }
    if (currentStep < STEP_COUNT) {
      setCurrentStep((s) => Math.min(s + 1, STEP_COUNT))
    } else {
      await handleSubmit(onFinalSubmit)()
    }
  }, [
    currentStep,
    funnel,
    getValues,
    handleSubmit,
    onFinalSubmit,
    territory,
    trigger,
  ])

  const goPrev = useCallback(() => {
    setCurrentStep((s) => Math.max(1, s - 1))
  }, [])

  const navValue = useMemo(
    () => ({
      goNext,
      goPrev,
      submitting,
      isFirstStep: currentStep <= 1,
      isLastStep: currentStep >= STEP_COUNT,
      planIntent,
      territory,
    }),
    [currentStep, goNext, goPrev, planIntent, submitting, territory]
  )

  return (
    <FormProvider {...methods}>
      <StepWizardProvider
        currentStep={currentStep}
        setCurrentStep={setCurrentStep}
        totalSteps={STEP_COUNT}
      >
        <NetworkWizardNavProvider value={navValue}>
          <NetworkNewWizardInner />
        </NetworkWizardNavProvider>
      </StepWizardProvider>
    </FormProvider>
  )
}

export const NetworkNewWizardView = () => {
  const { t } = useTranslation()
  return (
    <>
      <Meta title={t('networks.wizard.meta.title')} />
      <NetworkNewWizard />
    </>
  )
}
