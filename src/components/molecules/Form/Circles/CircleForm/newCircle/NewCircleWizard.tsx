import { useMutation } from '@apollo/client/react'
import {
  Box,
  Button,
  Container,
  Flex,
  Heading,
  HStack,
  Stack,
  Text,
  VStack,
} from '@chakra-ui/react'
import React, { useEffect, useState } from 'react'
import {
  FormProvider,
  useForm,
  useFormContext,
  useWatch,
} from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { CommunityCardPreview } from '@/components/molecules/Cards/CommunityCard/CommunityCardPreview'
import { PrevNextNav } from '@/components/molecules/Pager/PrevNextNav'
import { StepperDiptychLayout } from '@/components/templates/StepperDiptychLayout'
import { COMMUNITY_CREATED_PARAM } from '@/components/views/circles/CommunityCreatedNextSteps'
import { StepWizardProvider } from '@/components/wizard/StepWizardContext'
import { NewCommunityDocument } from '@/graphql/api/generated'
import {
  type CreationSource,
  useCreationFunnelTracking,
} from '@/hooks/useCreationFunnelTracking'
import { CommunitiesRoutes, NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate } from '@/routing'
import { base64ToFile } from '@/utils/image'

import {
  type CreateCommunityFailure,
  describeCreateCommunityError,
  networkSlugFromIri,
  territoryInput,
} from './createCommunityError'
import { CreateCommunityFailureAlert } from './CreateCommunityFailureAlert'
import { CommunityTypeField } from './steps/CommunityTypeField'
import { DetailsStep } from './steps/DetailsStep'
import { LocationStep } from './steps/LocationStep'
import { MediaStep } from './steps/MediaStep'
import { NameStep } from './steps/NameStep'
import { CircleWizardFormData } from './types'

type Step = {
  id: number
  title: string
  description: string
  component: React.ReactNode
}

type NewCircleWizardProps = {
  parent?: string
  title?: string
  onSuccess?: () => void
  /** Network IRIs to associate with the new community */
  networkIris?: string[]
  /** Show a live community-card preview alongside the form (standalone creation page). */
  showPreview?: boolean
  /**
   * `embedded` (default): compact layout used inside modals (network wizard,
   * sub-community, network communities manager).
   * `page`: full-screen diptych layout matching the network creation wizard.
   */
  variant?: 'page' | 'embedded'
  /**
   * Closes the dialog hosting the wizard. Needed to leave it for another page: a navigation
   * started while a Chakra dialog is open is cancelled.
   */
  onRequestClose?: () => void
  /** Where the wizard was opened from, for the creation funnel. Defaults from the context. */
  source?: CreationSource
  /**
   * `open` (default): land on the new community once created. `stay`: keep the host flow on
   * screen (network wizard, which goes on with its next step) and offer a link instead.
   */
  afterCreate?: 'open' | 'stay'
}

const STEP_NAMES = ['identity', 'details'] as const

/** Live preview fed by the wizard form values; rendered only when showPreview is set. */
const WizardLivePreview = () => {
  const { control } = useFormContext<CircleWizardFormData>()
  const values = useWatch({ control })

  return (
    <CommunityCardPreview
      name={values.name ?? ''}
      type={values.type ?? 'neighborhood'}
      customTypeLabel={values.customTypeLabel ?? ''}
      city={values.city ?? ''}
      logo={values.logo as CircleWizardFormData['logo']}
      cover={values.cover as CircleWizardFormData['cover']}
    />
  )
}

export const NewCircleWizard = (props: NewCircleWizardProps = {}) => {
  const {
    parent,
    title,
    onSuccess,
    networkIris,
    showPreview,
    variant = 'embedded',
    onRequestClose,
    afterCreate = 'open',
  } = props
  const source: CreationSource =
    props.source ??
    (parent ? 'sub_community' : variant === 'page' ? 'page' : 'network_manager')
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [currentStep, setCurrentStep] = useState(0)
  const [createCommunity, { loading }] = useMutation(NewCommunityDocument)
  const funnel = useCreationFunnelTracking('community_creation', {
    source,
    stepNames: STEP_NAMES,
    currentStep,
  })
  const [failure, setFailure] = useState<Exclude<
    CreateCommunityFailure,
    { kind: 'unknown' }
  > | null>(null)
  const methods = useForm<CircleWizardFormData>({
    defaultValues: {
      name: '',
      type: 'neighborhood',
      customTypeLabel: '',
      address: '',
      city: '',
      latitude: '',
      longitude: '',
      explicitLocationLabel: '',
      description: '',
      indexable: true,
      logo: undefined,
      cover: undefined,
      territoryMode: 'siret',
      siret: '',
      siretLookupStatus: 'empty',
      declaredTerritoryName: '',
      declaredPopulation: '',
    },
  })

  // Steps are checked with `trigger`, never submitted, so react-hook-form does not re-validate
  // on change by itself: a message stays until the next click. Re-check a field in error as it
  // is edited, so the message goes as soon as the value is fixed.
  useEffect(() => {
    const subscription = methods.watch((_values, { name }) => {
      if (name && methods.getFieldState(name).error) void methods.trigger(name)
    })
    return () => subscription.unsubscribe()
  }, [methods])

  // A full network refuses the community: its managers get a way to the subscription page.
  const fullNetworkSlug =
    networkIris?.length === 1 ? networkSlugFromIri(networkIris[0]) : null
  const openNetworkSubscription = fullNetworkSlug
    ? () => {
        onRequestClose?.()
        // Leave the dialog time to close: a navigation started under it is cancelled.
        setTimeout(
          () =>
            navigate(
              generatePath(NetworksRoutes.SettingsSubscription, {
                slug: fullNetworkSlug,
              })
            ),
          onRequestClose ? 150 : 0
        )
      }
    : undefined

  const handleSubmit = async ({
    logo,
    cover,
    removeLogo,
    removeCover,
    // `city` is preview-only; the API derives it from the full address.
    city: _city,
    territoryMode,
    siret,
    siretLookupStatus: _siretLookupStatus,
    declaredTerritoryName,
    declaredPopulation,
    ...input
  }: CircleWizardFormData) => {
    setFailure(null)
    const details = {
      community_type: input.type,
      territory_mode: input.type === 'local_authority' ? territoryMode : null,
      has_location: Boolean(input.address),
      has_logo: !!logo,
      has_cover: !!cover,
      in_network: Boolean(networkIris?.length),
      is_sub_community: Boolean(parent),
    }
    funnel.submitted(details)

    try {
      const result = await createCommunity({
        variables: {
          input: {
            logo: logo ? base64ToFile(logo) : undefined,
            cover: cover ? base64ToFile(cover) : undefined,
            ...input,
            ...territoryInput({
              type: input.type,
              territoryMode,
              siret,
              declaredTerritoryName,
              declaredPopulation,
            }),
            ...(parent && ({ parent } as { parent?: string })),
            ...(networkIris &&
              networkIris.length > 0 && { networks: networkIris }),
          } as any,
        },
      })

      if (result.data?.createCircle?.circle) {
        const createdCircle = result.data.createCircle.circle

        funnel.completed(details)

        const communityShowPath = generatePath(CommunitiesRoutes.Show, {
          slug: createdCircle.slug,
        })

        if (afterCreate === 'stay') {
          // The host flow goes on (network wizard): the new community is one click away.
          toast.success(
            <Box>
              <Text mb={2}>{t('toasts:communities.new.success')}</Text>
              <Button
                size="sm"
                colorPalette="brand"
                onClick={() => {
                  navigate(communityShowPath)
                  toast.dismiss()
                }}
              >
                {t('global:view', {
                  defaultValue: 'Voir la communauté',
                })}
              </Button>
            </Box>
          )
          onSuccess?.()
          return
        }

        // Every other flow lands on the new community, where its next steps are offered.
        toast.success(t('toasts:communities.new.success'))
        // Hosts close their dialog here: a navigation started under an open dialog is cancelled.
        onSuccess?.()
        const landing = `${communityShowPath}?${COMMUNITY_CREATED_PARAM}=1`
        setTimeout(() => navigate(landing), onSuccess ? 150 : 0)
      }
    } catch (error) {
      const described = describeCreateCommunityError(error)
      // seatLimit, territory or unknown: the first two are answers the user can act on.
      funnel.failed('create', described.kind, details)

      if (described.kind === 'unknown') {
        toast.error(t('toasts:communities.new.error'))
        return
      }
      setFailure(described)
      // A refused SIRET or declaration is fixed on the first step, where it was typed.
      if (described.kind === 'territory') setCurrentStep(0)
    }
  }

  const steps: Step[] = [
    {
      id: 1,
      title: t('communities.new.steps.identity.title'),
      description: t('communities.new.steps.identity.description'),
      component: (
        <VStack gap={8} w="full" maxW="xl" align="stretch">
          <NameStep />
          <CommunityTypeField />
          <LocationStep />
        </VStack>
      ),
    },
    {
      id: 2,
      title: t('communities.new.steps.details.title'),
      description: t('communities.new.steps.details.description'),
      component: (
        <VStack gap={8} w="full" align="stretch">
          <MediaStep />
          <DetailsStep />
        </VStack>
      ),
    },
  ]

  const handleNext = async () => {
    // Focus the first field to fix, so keyboard and screen-reader users land on it.
    const isValid = await methods.trigger(undefined, { shouldFocus: true })
    if (!isValid) {
      funnel.stepBlocked(Object.keys(methods.formState.errors))
    }
    if (isValid) {
      if (currentStep === steps.length - 1) {
        await handleSubmit(methods.getValues())
      } else {
        setCurrentStep((prev) => prev + 1)
      }
    }
  }

  const handlePrev = () => {
    setCurrentStep((prev) => prev - 1)
  }

  const failureAlert = failure ? (
    <CreateCommunityFailureAlert
      failure={failure}
      onOpenSubscription={
        failure.kind === 'seatLimit' ? openNetworkSubscription : undefined
      }
    />
  ) : null

  // Page variant: full-screen diptych layout, mirroring the network wizard
  // (NetworkNewWizardGeneralStep). Modals keep the compact layout below.
  if (variant === 'page') {
    const activeStep = steps[currentStep]
    const isLastStep = currentStep === steps.length - 1

    return (
      <FormProvider {...methods}>
        <StepWizardProvider
          currentStep={currentStep + 1}
          setCurrentStep={(s) => setCurrentStep(s - 1)}
          totalSteps={steps.length}
        >
          <StepperDiptychLayout
            title={title && currentStep === 0 ? title : activeStep.title}
            description={activeStep.description}
            shellGradient
            shellGradientVariant="green"
            rightContentAlignment="center"
            leftElement={
              <Stack
                gap={{ base: 6, md: 8 }}
                w="full"
                maxW={isLastStep ? '2xl' : 'xl'}
                alignSelf="stretch"
              >
                {activeStep.component}
                {failureAlert}
                <Flex justify="center" pt={{ base: 4, md: 6 }}>
                  <PrevNextNav
                    prev={
                      currentStep > 0
                        ? {
                            onClick: handlePrev,
                            disabled: loading,
                            title: t('global:previous'),
                          }
                        : undefined
                    }
                    next={{
                      onClick: handleNext,
                      loading,
                      disabled: loading,
                      colorPalette: 'blue',
                      title: isLastStep ? t('global:create') : t('global:next'),
                    }}
                  />
                </Flex>
              </Stack>
            }
            rightElement={<WizardLivePreview />}
          />
        </StepWizardProvider>
      </FormProvider>
    )
  }

  return (
    <FormProvider {...methods}>
      <Container py={{ base: '16', md: '24' }}>
        <Flex
          gap="10"
          w="full"
          align="flex-start"
          justify="center"
          direction={{ base: 'column', lg: 'row' }}
        >
          <VStack flex="1" gap="8" w="full">
            <VStack gap="1" textAlign="center">
              {title && currentStep === 0 ? (
                <Heading
                  fontSize={{ base: '2xl', md: '3xl' }}
                  fontWeight="bold"
                >
                  {title}
                </Heading>
              ) : (
                <Heading
                  fontSize={{ base: '2xl', md: '3xl' }}
                  fontWeight="bold"
                >
                  {steps[currentStep].title}
                </Heading>
              )}
              <Text color="fg.muted">{steps[currentStep].description}</Text>
            </VStack>
            <Flex gap="4" w="full" justifyContent="center">
              {steps[currentStep].component}
            </Flex>
            {failureAlert && (
              <Box w="full" maxW="xl">
                {failureAlert}
              </Box>
            )}
            <HStack gap="4" justify="center">
              {currentStep > 0 && (
                <Button
                  variant="outline"
                  onClick={handlePrev}
                  disabled={loading}
                >
                  <LuChevronLeft /> {t('global:previous')}
                </Button>
              )}
              {currentStep === steps.length - 1 ? (
                <Button
                  colorPalette="brand"
                  onClick={handleNext}
                  loading={loading}
                >
                  {t('global:create')}
                </Button>
              ) : (
                <Button
                  colorPalette="brand"
                  onClick={handleNext}
                  loading={loading}
                >
                  {t('global:next')} <LuChevronRight />
                </Button>
              )}
            </HStack>
            <HStack textStyle="sm" color="fg.muted" gap="1">
              {t('global:stepXonY', {
                x: currentStep + 1,
                y: steps.length,
              })}
            </HStack>
          </VStack>
          {showPreview && (
            <Box flex="1" hideBelow="lg" position="sticky" top="24" w="full">
              <WizardLivePreview />
            </Box>
          )}
        </Flex>
      </Container>
    </FormProvider>
  )
}
