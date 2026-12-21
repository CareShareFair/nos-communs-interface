import { useMutation, useQuery } from '@apollo/client/react'
import { Box, Container, Flex, Text } from '@chakra-ui/react'
import React, { useEffect, useMemo } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaImages, FaInfo, FaSave } from 'react-icons/fa'
import { FiHome } from 'react-icons/fi'
import { TbCircles } from 'react-icons/tb'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import {
  StepNextButton,
  StepPreviousButton,
} from '@/components/atoms/Button/StepNavigationButton'
import { Meta } from '@/components/atoms/Meta/Meta'
import { InformationMaterialForm } from '@/components/molecules/Form/Pooling/Material/InformationMaterialForm/InformationMaterialForm'
import {
  InformationFormValues,
  MaterialFormSteps,
} from '@/components/molecules/Form/Pooling/Material/types'
import { inUserSpace } from '@/components/templates/AccountManagement/inUserSpace'
import {
  BreadcrumbCurrentLink,
  BreadcrumbLink,
  BreadcrumbRoot,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  StepsContent,
  StepsItem,
  StepsList,
  StepsRoot,
} from '@/components/ui/steps'
import { isPremiumPlanSlug } from '@/domain/subscription/plans'
import {
  CreateMaterialDocument,
  CreateMaterialInput,
  CreateMaterialMutation,
  CreateMaterialMutationVariables,
  InformationMaterialForm_CirclesOptionsDocument,
  InformationMaterialForm_NetworkCirclesOptionsDocument,
} from '@/graphql/api/generated'
import { useContext } from '@/hooks/useContext'
import { useContextualPath } from '@/hooks/useContextualPath'
import { useTracking } from '@/hooks/useTracking'
import { CREATION_PAR_DEFAUT } from '@/nosCommuns/listingType'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'
import { useNavigate } from '@/routing'

const MaterialNew = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const auth = useAuth()
  const { captureEvent } = useTracking()
  const { contextIri, isCircle, isNetwork, contextName } = useContext()
  const { generateContextualPath } = useContextualPath()
  const [createMaterial] = useMutation<
    CreateMaterialMutation,
    CreateMaterialMutationVariables
  >(CreateMaterialDocument)

  // Get circle data with subscription information (only for user context)
  const { data: circlesData } = useQuery(
    InformationMaterialForm_CirclesOptionsDocument,
    {
      skip: !auth?.user || isCircle,
    }
  )

  // Get network circles data for circle or network context
  const { data: networkCirclesData } = useQuery(
    InformationMaterialForm_NetworkCirclesOptionsDocument,
    {
      skip: !isCircle && !isNetwork,
    }
  )

  const activeCircle = useMemo(() => {
    if (!isCircle || !contextIri) {
      return null
    }

    // In circle context, find the circle in network circles data
    if (networkCirclesData?.networks?.edges) {
      for (const networkEdge of networkCirclesData.networks.edges) {
        if (networkEdge.node?.circles?.edges) {
          const circle = networkEdge.node.circles.edges
            .map((edge) => edge?.node)
            .find((c) => c?.id === contextIri)
          if (circle) {
            return {
              id: circle.id,
              name: circle.name,
              networks: circle.networks,
            }
          }
        }
      }
    }

    // Fallback to myCircles for user context
    if (circlesData?.myCircles?.edges) {
      return (
        circlesData.myCircles.edges
          ?.map((edge) => edge?.node)
          .find((circle) => circle?.id === contextIri) || null
      )
    }

    return null
  }, [isCircle, contextIri, circlesData, networkCirclesData])

  // Check if co-ownership is available based on current context/subscription
  const hasEligibleSubscription = useMemo(() => {
    // For network context, co-ownership is available when the current network
    // has an active subscription and includes at least 2 communities.
    if (isNetwork && contextIri && networkCirclesData?.networks?.edges) {
      const network = networkCirclesData.networks.edges
        .map((edge) => edge?.node)
        .find((node) => node?.id === contextIri)

      const circles =
        network?.circles?.edges
          ?.map((edge) => edge?.node)
          .filter((c) => c != null) ?? []

      const hasActiveSubscription = circles.some((circle) =>
        (circle?.networks?.edges ?? []).some(
          (networkEdge) => networkEdge?.node?.subscription?.active === true
        )
      )

      return hasActiveSubscription
    }

    // For circle context, check if circle is in a network with at least 2 circles
    if (isCircle && networkCirclesData?.networks?.edges) {
      for (const networkEdge of networkCirclesData.networks.edges) {
        if (networkEdge.node?.circles?.edges) {
          const circles = networkEdge.node.circles.edges
            .map((edge) => edge?.node)
            .filter((c) => c != null)

          // Check if current circle is in this network and network has at least 2 circles
          const isInNetwork = circles.some((c) => c?.id === contextIri)
          if (isInNetwork && circles.length >= 2) {
            // If circle is in a network with other circles, enable co-ownership
            // Subscription check is optional - being in a network with others is sufficient
            return true
          }
        }
      }
      return false
    }

    // For user context, check subscription as before
    if (!isCircle && activeCircle) {
      const network = activeCircle?.networks?.edges?.[0]?.node
      return isPremiumPlanSlug(network?.subscription?.plan?.slug)
    }

    return false
  }, [isCircle, isNetwork, activeCircle, networkCirclesData, contextIri])

  // In creation form, we never show the main ownership selector
  // The owner is always the current context (user or circle)
  const canChangeMainOwnership = false

  const steps = [
    {
      name: MaterialFormSteps.Informations,
      label: t('pooling.form.informations.title'),
      icon: <FaInfo />,
    },
    {
      name: MaterialFormSteps.Medias,
      label: t('pooling.form.images.title'),
      icon: <FaImages />,
    },
    {
      name: MaterialFormSteps.Conditions,
      label: t('pooling.form.conditions.title'),
      icon: <TbCircles />,
    },
  ]

  // Set default mainOwnership based on context
  // Use contextIri directly when in circle context to ensure it's always set
  const defaultMainOwnership = useMemo(() => {
    if (isNetwork) {
      return undefined
    }
    if (isCircle && contextIri) {
      // Circle ID should already be in IRI format (/circles/...)
      return contextIri
    }
    if (auth?.user?.id) {
      // User ID should already be in IRI format (/users/...)
      return auth.user.id
    }
    return undefined
  }, [isCircle, isNetwork, contextIri, auth?.user?.id])

  const methods = useForm<InformationFormValues>({
    defaultValues: {
      mainOwnership: defaultMainOwnership,
    },
  })

  const {
    handleSubmit,
    formState: { isSubmitting },
    setValue,
  } = methods

  // Ensure mainOwnership is always set correctly, especially when context changes
  useEffect(() => {
    if (defaultMainOwnership) {
      setValue('mainOwnership', defaultMainOwnership)
    }
  }, [defaultMainOwnership, setValue])

  const onSubmit = (input: InformationFormValues) => {
    captureEvent('material_creation_started', {
      material_name: input.name,
      material_brand: input.brand,
      material_model: input.model,
    })

    // Ensure mainOwnership is set correctly based on context
    const mainOwnership = input.mainOwnership || defaultMainOwnership

    createMaterial({
      variables: {
        input: {
          ...CREATION_PAR_DEFAUT,
          ...input,
          mainOwnership,
        },
      },
    })
      .then((r) => {
        if (r.data?.createMaterial?.material) {
          captureEvent('material_created', {
            material_id: r.data.createMaterial.material.id,
            material_slug: r.data.createMaterial.material.slug,
            material_name: r.data.createMaterial.material.name,
            material_brand: input.brand,
            material_model: input.model,
          })

          toast.success(t('toasts:pooling.new.success'))
          navigate(
            generateContextualPath('materialEditStep', {
              materialSlug: r.data.createMaterial.material.slug,
              step: MaterialFormSteps.Medias,
            })
          )
        }
      })
      .catch((error) => {
        captureEvent('material_creation_error', {
          material_name: input.name,
          material_brand: input.brand,
          material_model: input.model,
          error_message: error.message,
        })
        toast.error(t('toasts:pooling.new.error'))
      })
  }

  const onInvalidSubmit = (
    errors: Partial<Record<keyof InformationFormValues, unknown>>
  ) => {
    if (isNetwork && errors.mainOwnership) {
      toast.error(t('toasts:pooling.new.mainOwnershipNetworkRequired'))
    }
  }

  const stepContentBg = useColorModeValue('white', 'gray.700')

  return (
    <>
      <Meta title={t('pooling.new.meta.title')} />

      <Container maxW="8xl">
        <BreadcrumbRoot py={2} color="brand.600">
          <BreadcrumbLink asChild>
            <Link to="/">
              <FiHome />
            </Link>
          </BreadcrumbLink>
          {isCircle || isNetwork ? (
            <>
              <BreadcrumbLink asChild>
                <Link to={generateContextualPath('dashboard')}>
                  {contextName ?? t('pooling.my_materials.index.title')}
                </Link>
              </BreadcrumbLink>
              <BreadcrumbLink asChild>
                <Link to={generateContextualPath('materials')}>
                  {t('menu.my.materials_network', {
                    context: isCircle ? 'circle' : 'network',
                  })}
                </Link>
              </BreadcrumbLink>
            </>
          ) : (
            <BreadcrumbLink asChild>
              <Link to={PoolingRoutes.MyMaterials}>
                {t('pooling.my_materials.index.title')}
              </Link>
            </BreadcrumbLink>
          )}
          <BreadcrumbCurrentLink>
            {t('pooling.new.title')}
          </BreadcrumbCurrentLink>
        </BreadcrumbRoot>

        <Box
          bg={useColorModeValue('white', 'gray.900')}
          p={{ base: 4, md: 10 }}
          mb={10}
          rounded={{ base: '2xl', md: '3xl' }}
          shadow="full"
          maxW="8xl"
        >
          <StepsRoot defaultStep={0} count={steps.length} linear>
            {/* Nos Communs : sur téléphone, titre de l'étape en clair au-dessus des pastilles. */}
            <Text hideFrom="md" fontSize="sm" fontWeight="semibold" mb={3}>
              {t('pooling.form.displayMode.stepOf', {
                current: 1,
                total: steps.length,
                label: steps[0]?.label,
              })}
            </Text>
            <StepsList>
              {steps.map((_step, index) => {
                const isDisabled = index > 0
                const tooltipKey = isDisabled
                  ? index === 1
                    ? 'pooling.form.images.disabledTooltip'
                    : 'pooling.form.conditions.disabledTooltip'
                  : undefined

                return (
                  <StepsItem
                    key={`step-item-${index}`}
                    index={index}
                    title={_step.label}
                    icon={_step.icon}
                    tooltipContent={tooltipKey ? t(tooltipKey) : undefined}
                    titleHideBelow="md"
                  />
                )
              })}
            </StepsList>

            <FormProvider {...methods}>
              {steps.map((_step, index) => (
                <StepsContent index={index} key={`step-content-${index}`}>
                  <form
                    onSubmit={
                      index === 0
                        ? handleSubmit(onSubmit, onInvalidSubmit)
                        : (e) => e.preventDefault()
                    }
                  >
                    <Box
                      p={{ base: 4, md: 8 }}
                      bg={stepContentBg}
                      my={{ base: 4, md: 8 }}
                      rounded="2xl"
                    >
                      {index === 0 && (
                        <InformationMaterialForm
                          canChangeMainOwnership={canChangeMainOwnership}
                          isScopeEligible={hasEligibleSubscription}
                          activeCircle={activeCircle}
                        />
                      )}
                      {index === 1 && (
                        <Box textAlign="center" py="8">
                          <p>{t('pooling.form.images.disabledTooltip')}</p>
                        </Box>
                      )}
                      {index === 2 && (
                        <Box textAlign="center" py="8">
                          <p>
                            {t('pooling.form.conditions.step')} -{' '}
                            {t('global:comingSoon')}
                          </p>
                        </Box>
                      )}
                    </Box>
                    <Flex justifyContent="space-between">
                      {index > 0 && <StepPreviousButton />}
                      {index === 0 ? (
                        <Button
                          type="submit"
                          variant="solid"
                          size="sm"
                          colorPalette="brand"
                          loading={isSubmitting}
                          ml="auto"
                        >
                          {t('global:save')}
                          <FaSave />
                        </Button>
                      ) : (
                        <StepNextButton />
                      )}
                    </Flex>
                  </form>
                </StepsContent>
              ))}
            </FormProvider>
          </StepsRoot>
        </Box>
      </Container>
    </>
  )
}

export const MaterialNewView = inUserSpace(MaterialNew)
