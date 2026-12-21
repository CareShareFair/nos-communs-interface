import 'react-phone-number-input/style.css'

import { useQuery } from '@apollo/client/react'
import {
  Box,
  Flex,
  Input,
  SimpleGrid,
  Text,
  Textarea,
  VStack,
} from '@chakra-ui/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaEllo, FaStar } from 'react-icons/fa'
import { LuSparkles } from 'react-icons/lu'

import { useAuth } from '@/auth/useAuth'
import { OwnershipMaterialForm } from '@/components/atoms/Form/Material/Ownership/OwnershipMaterialForm'
import { RequiredAsterisk } from '@/components/atoms/Form/RequiredAsterisk'
import { EmphasisText } from '@/components/atoms/Text/EmphasisText'
import { Field } from '@/components/ui/field'
import { PremiumBadge } from '@/components/ui/premium-badge'
import { isPremiumPlanSlug } from '@/domain/subscription/plans'
import {
  ConditionsMaterialForm_NetworkCirclesDocument,
  InformationMaterialForm_CirclesOptionsDocument,
  InformationMaterialForm_NetworkCirclesOptionsDocument,
} from '@/graphql/api/generated'
import { useContext } from '@/hooks/useContext'
import { UserRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

import { CategoryPicker } from '../CategoryPicker/CategoryPicker'
import { InformationFormValues, InformationMaterialFormProps } from '../types'

interface OwnershipMaterialOption {
  value: string
  label: string
  logoUrl?: string
  plan?: string
  group?: string
  depth?: number
  disabled?: boolean
}

export const InformationMaterialForm = ({
  material,
  canChangeMainOwnership = true,
  categoryColumnSticky = true,
  isScopeEligible: isScopeEligibleProp,
  activeCircle,
}: InformationMaterialFormProps) => {
  const { control, register, setValue, watch } =
    useFormContext<InformationFormValues>()
  const { t } = useTranslation()

  const auth = useAuth()
  const { contextIri, isCircle, isNetwork, contextName } = useContext()

  const isMountedRef = useRef(true)

  const [circleOptions, setCircleOptions] = useState<OwnershipMaterialOption[]>(
    []
  )

  const mainOwnership = useWatch({ control, name: 'mainOwnership' })
  const coOwnershipOptions = circleOptions.map((option) => ({
    ...option,
    disabled: option.value === mainOwnership || Boolean(option.disabled),
  }))
  const [isScopeEligible, setIsScopeEligible] = useState(false)

  const ownerships = watch('ownerships')

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  useEffect(() => {
    if (mainOwnership && ownerships?.some((value) => value === mainOwnership)) {
      const updatedOwnerships = ownerships.filter(
        (value) => value !== mainOwnership
      )
      setValue('ownerships', updatedOwnerships)
    }
  }, [mainOwnership, ownerships, setValue])

  const shouldLoadNetworkCirclesOptions = isCircle || isNetwork

  const { data: networkCirclesOptionsData } = useQuery(
    InformationMaterialForm_NetworkCirclesOptionsDocument,
    {
      skip: !shouldLoadNetworkCirclesOptions,
    }
  )

  const { data: networkHierarchyData } = useQuery(
    ConditionsMaterialForm_NetworkCirclesDocument,
    {
      skip: !isNetwork,
    }
  )

  const circleLogoById = useMemo(() => {
    const map = new Map<string, string | undefined>()

    auth.user?.circleMemberships?.edges?.forEach((edge) => {
      const circle = edge.node?.circle
      if (!circle) return
      map.set(circle.id, circle.logo?.contentUrl)
    })

    networkHierarchyData?.networks?.edges?.forEach((networkEdge) => {
      networkEdge.node?.circles?.edges?.forEach((circleEdge) => {
        const circle = circleEdge.node
        if (!circle) return
        map.set(circle.id, circle.logo?.contentUrl)
      })
    })

    return map
  }, [auth.user?.circleMemberships?.edges, networkHierarchyData])

  useEffect(() => {
    if (!shouldLoadNetworkCirclesOptions || !networkCirclesOptionsData) {
      return
    }
    // Network mode uses the hierarchy query + tree building only (second effect).
    // If we merge circles here, we overwrite the tree with a flat list.
    if (isNetwork) {
      return
    }
    if (!isMountedRef.current) {
      return
    }
    const data = networkCirclesOptionsData
    if (!data.networks?.edges) {
      return
    }
    const allCircles: OwnershipMaterialOption[] = []
    data.networks.edges.forEach((networkEdge) => {
      if (isNetwork && contextIri && networkEdge.node?.id !== contextIri) {
        return
      }
      if (networkEdge.node?.circles?.edges) {
        networkEdge.node.circles.edges.forEach((circleEdge) => {
          if (circleEdge.node) {
            const { id, name, networks } = circleEdge.node
            const subscription = networks?.edges?.[0]?.node?.subscription
            if (!allCircles.find((c) => c.value === id)) {
              allCircles.push({
                value: id,
                label: name,
                logoUrl: circleLogoById.get(id),
                plan: subscription?.plan?.slug,
                group: t('communities.my_communities.index.title'),
              })
            }
          }
        })
      }
    })
    setCircleOptions(allCircles)
  }, [
    shouldLoadNetworkCirclesOptions,
    networkCirclesOptionsData,
    isNetwork,
    contextIri,
    circleLogoById,
    t,
  ])

  const planByCircleId = useMemo(() => {
    const map = new Map<string, string | undefined>()
    networkCirclesOptionsData?.networks?.edges?.forEach((networkEdge) => {
      if (isNetwork && contextIri && networkEdge.node?.id !== contextIri) {
        return
      }
      networkEdge.node?.circles?.edges?.forEach((circleEdge) => {
        const circle = circleEdge.node
        if (!circle) return
        map.set(
          circle.id,
          circle.networks?.edges?.[0]?.node?.subscription?.plan?.slug
        )
      })
    })
    return map
  }, [networkCirclesOptionsData, isNetwork, contextIri])

  const planByCircleIdAllNetworks = useMemo(() => {
    const map = new Map<string, string | undefined>()
    networkCirclesOptionsData?.networks?.edges?.forEach((networkEdge) => {
      networkEdge.node?.circles?.edges?.forEach((circleEdge) => {
        const circle = circleEdge.node
        if (!circle) return
        map.set(
          circle.id,
          circle.networks?.edges?.[0]?.node?.subscription?.plan?.slug
        )
      })
    })
    return map
  }, [networkCirclesOptionsData])

  /**
   * Plan display names, straight from the API so the badge follows `subscription_plan` and its
   * translations instead of a hardcoded label. Unscoped on purpose: this only feeds a label.
   */
  const planNameByCircleId = useMemo(() => {
    const map = new Map<string, string | undefined>()
    networkCirclesOptionsData?.networks?.edges?.forEach((networkEdge) => {
      networkEdge.node?.circles?.edges?.forEach((circleEdge) => {
        const circle = circleEdge.node
        if (!circle) return
        map.set(
          circle.id,
          circle.networks?.edges?.[0]?.node?.subscription?.plan?.name
        )
      })
    })
    return map
  }, [networkCirclesOptionsData])

  /** Circles that belong to the contextual network (editable in network context). */
  const contextAllowedCircleIds = useMemo(() => {
    const ids = new Set<string>()
    if (
      !isNetwork ||
      !contextIri ||
      !networkCirclesOptionsData?.networks?.edges
    ) {
      return ids
    }
    for (const ne of networkCirclesOptionsData.networks.edges) {
      if (ne.node?.id !== contextIri) continue
      ne.node.circles?.edges?.forEach((ce) => {
        if (ce.node?.id) ids.add(ce.node.id)
      })
      break
    }
    return ids
  }, [isNetwork, contextIri, networkCirclesOptionsData])

  const materialOwnershipCircleIris = useMemo(() => {
    const ids = new Set<string>()
    if (!material?.mainOwnership?.ownerIRI && !material?.ownerships?.length) {
      return ids
    }
    if (material.mainOwnership?.ownerIRI) {
      ids.add(material.mainOwnership.ownerIRI)
    }
    material.ownerships?.forEach((o) => {
      if (o?.ownerIRI) ids.add(o.ownerIRI)
    })
    return ids
  }, [material])

  useEffect(() => {
    if (!isNetwork || !networkHierarchyData?.networks?.edges) {
      return
    }

    type TreeNode = {
      slug?: string
      children?: TreeNode[]
    }

    const nextOptions: OwnershipMaterialOption[] = []
    const seenIds = new Set<string>()

    networkHierarchyData.networks.edges.forEach((networkEdge) => {
      const network = networkEdge.node
      if (!network) return
      if (contextIri && network.id !== contextIri) return

      const networkLabel = network.name?.trim() || network.slug || ''
      const circlesBySlug = new Map(
        (network.circles?.edges ?? [])
          .map((edge) => edge?.node)
          .filter((circle): circle is NonNullable<typeof circle> => !!circle)
          .map((circle) => [circle.slug, circle] as const)
      )

      const addCircleOption = (circleSlug: string, depth: number) => {
        const circle = circlesBySlug.get(circleSlug)
        if (!circle || seenIds.has(circle.id)) return
        seenIds.add(circle.id)
        nextOptions.push({
          value: circle.id,
          label: circle.name,
          logoUrl: circle.logo?.contentUrl ?? circleLogoById.get(circle.id),
          depth,
          plan: planByCircleId.get(circle.id),
          group: networkLabel,
          disabled: false,
        })
      }

      const traverseTree = (nodes: TreeNode[], depth: number) => {
        nodes.forEach((node) => {
          const slug = node.slug
          if (!slug) return
          const circle = circlesBySlug.get(slug)
          if (!circle) return
          addCircleOption(slug, depth)
          traverseTree(node.children ?? [], depth + 1)
        })
      }

      const communitiesTree = Array.isArray(network.communitiesTree)
        ? (network.communitiesTree as TreeNode[])
        : []

      if (communitiesTree.length > 0) {
        traverseTree(communitiesTree, 0)
      }

      ;(network.circles?.edges ?? [])
        .map((edge) => edge?.node)
        .filter((circle): circle is NonNullable<typeof circle> => !!circle)
        .sort((a, b) =>
          a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' })
        )
        .forEach((circle) => {
          if (seenIds.has(circle.id)) return
          nextOptions.push({
            value: circle.id,
            label: circle.name,
            logoUrl: circle.logo?.contentUrl ?? circleLogoById.get(circle.id),
            depth: 0,
            plan: planByCircleId.get(circle.id),
            group: networkLabel,
            disabled: false,
          })
          seenIds.add(circle.id)
        })
    })

    // Co-owners / main owner outside the active network: show for context, lock edits
    if (
      networkCirclesOptionsData?.networks?.edges &&
      materialOwnershipCircleIris.size > 0
    ) {
      for (const circleId of materialOwnershipCircleIris) {
        if (seenIds.has(circleId)) continue
        if (contextAllowedCircleIds.has(circleId)) continue

        for (const networkEdge of networkCirclesOptionsData.networks.edges) {
          const hit = networkEdge.node?.circles?.edges?.find(
            (ce) => ce?.node?.id === circleId
          )
          const circle = hit?.node
          if (!circle) continue

          nextOptions.push({
            value: circle.id,
            label: circle.name,
            logoUrl: circleLogoById.get(circle.id),
            depth: 0,
            plan: planByCircleIdAllNetworks.get(circle.id),
            group: t('pooling.form.mainOwnership.outsideContextGroup'),
            disabled: true,
          })
          seenIds.add(circle.id)
          break
        }
      }
    }

    setCircleOptions(nextOptions)
  }, [
    isNetwork,
    networkHierarchyData,
    contextIri,
    planByCircleId,
    planByCircleIdAllNetworks,
    materialOwnershipCircleIris,
    networkCirclesOptionsData,
    contextAllowedCircleIds,
    circleLogoById,
    t,
  ])

  const { data: circlesOptionsData } = useQuery(
    InformationMaterialForm_CirclesOptionsDocument,
    {
      skip: shouldLoadNetworkCirclesOptions,
    }
  )

  useEffect(() => {
    if (shouldLoadNetworkCirclesOptions || !circlesOptionsData) {
      return
    }
    if (!isMountedRef.current) {
      return
    }
    if (!circlesOptionsData.myCircles?.edges) {
      return
    }
    const options = circlesOptionsData.myCircles.edges.map((edge) => {
      const { id, name, networks } = edge.node!
      const subscription = networks?.edges?.[0]?.node?.subscription
      return {
        value: id,
        label: name,
        logoUrl: circleLogoById.get(id),
        plan: subscription?.plan?.slug,
        group: t('communities.my_communities.index.title'),
      }
    })
    setCircleOptions(options)
  }, [shouldLoadNetworkCirclesOptions, circlesOptionsData, circleLogoById, t])

  // Check if the current mainOwnership is eligible for co-ownership
  useEffect(() => {
    // If isScopeEligible is passed as prop, use it (from MaterialNewView)
    if (isScopeEligibleProp !== undefined) {
      setIsScopeEligible(isScopeEligibleProp)
      return
    }

    // Otherwise, find the circle in circleOptions that matches mainOwnership
    const circle = circleOptions.find(
      (option) => option.value === mainOwnership
    )

    // If we found the circle in options, check its plan
    if (circle) {
      setIsScopeEligible(isPremiumPlanSlug(circle.plan))
    } else {
      // If mainOwnership is not a circle or doesn't match any option, not eligible
      setIsScopeEligible(false)
    }
  }, [mainOwnership, circleOptions, isScopeEligibleProp])

  return (
    <VStack>
      <Flex
        direction={{ base: 'column', lg: 'row' }}
        w="100%"
        gap={{ base: 5, lg: 8 }}
        align="flex-start"
      >
        <Flex direction="column" w="100%" gap={5} flex="1" minW={0}>
          {isCircle && mainOwnership && (
            <Box
              p={4}
              borderWidth="1px"
              borderRadius="lg"
              bg="gray.50"
              _dark={{ bg: 'gray.700' }}
            >
              <Flex align="center" gap={2}>
                <FaEllo />
                <EmphasisText color="brand.fg">
                  {t('pooling.form.asCommunity.title', {
                    communityName:
                      circleOptions.find(
                        (option) => option.value === mainOwnership
                      )?.label || contextName,
                  })}
                </EmphasisText>
              </Flex>
            </Box>
          )}
          <Field
            w="100%"
            label={
              <>
                {t('pooling.form.name.label')} <RequiredAsterisk />
              </>
            }
          >
            <Input
              type="text"
              placeholder={t('pooling.form.name.placeholder')}
              required
              {...register('name', {
                value: material?.name,
                required: t('form.errors.required').toString(),
                minLength: {
                  value: 4,
                  message: t('form.errors.tooShort', {
                    count: 4,
                  }),
                },
              })}
            />
          </Field>
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={5}>
            <Field
              w={{ base: '100%', md: 'auto' }}
              label={t('pooling.form.brand.label')}
            >
              <Input
                type="text"
                required={false}
                {...register('brand', {
                  required: false,
                  value: material?.brand,
                })}
              />
            </Field>
            <Field label={t('pooling.form.model.label')}>
              <Input
                type="text"
                placeholder={t('pooling.form.model.placeholder')}
                required={false}
                {...register('model', {
                  required: false,
                  value: material?.model,
                })}
              />
            </Field>
          </SimpleGrid>
          <Field w="100%" label={t('pooling.form.reference.label')}>
            <Input
              type="text"
              placeholder={t('pooling.form.reference.placeholder')}
              {...register('reference', {
                value: material?.reference,
              })}
            />
          </Field>
          <Field w="100%" label={t('pooling.form.description.label')}>
            <Textarea
              rows={10}
              placeholder={t('pooling.form.description.placeholder')}
              onKeyDownCapture={(event) => {
                if (event.key === 'Enter') {
                  event.stopPropagation()
                }
              }}
              {...register('description', {
                value: material?.description,
              })}
            />
          </Field>
          {(isScopeEligible || isNetwork) && (
            <>
              <Box
                p={4}
                borderRadius="xl"
                bg="linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(147, 51, 234, 0.1) 100%)"
                borderWidth="1px"
                borderColor="brand.200"
                _dark={{
                  bg: 'linear-gradient(135deg, rgba(59, 130, 246, 0.15) 0%, rgba(147, 51, 234, 0.15) 100%)',
                  borderColor: 'blue.700',
                }}
              >
                <Flex align="flex-start" gap={3}>
                  {/* Option 1: Sparkle icon (current) - more modern, playful */}
                  <Box
                    color="brand.fg"
                    _dark={{ color: 'blue.400' }}
                    mt={0.5}
                    fontSize="xl"
                  >
                    <LuSparkles />
                  </Box>
                  {/* Option 2: Star icon (alternative) - more classic, premium feel
                  <Box
                    color="brand.fg"
                    _dark={{ color: 'blue.400' }}
                    mt={0.5}
                    fontSize="xl"
                  >
                    <FaStar />
                  </Box>
                  */}
                  <Box flex={1}>
                    {isScopeEligible && (
                      <>
                        <Flex align="center" gap={2}>
                          <Text
                            fontSize="sm"
                            fontWeight="semibold"
                            color="brand.700"
                            _dark={{ color: 'blue.200' }}
                          >
                            {t('pooling.form.coOwnership.feature.title')}
                          </Text>
                          <PremiumBadge
                            planName={
                              activeCircle?.networks?.edges?.[0]?.node
                                ?.subscription?.plan?.name ??
                              planNameByCircleId.get(mainOwnership)
                            }
                            icon="sparkle"
                            // icon="star" // Alternative: use star icon instead
                            size="sm"
                          />
                        </Flex>

                        <Text
                          fontSize="sm"
                          color="gray.500"
                          _dark={{ color: 'gray.400' }}
                        >
                          {t('pooling.form.coOwnership.feature.description')}
                        </Text>
                      </>
                    )}
                    {isNetwork && (
                      <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} mt={4}>
                        <VStack align="stretch" gap={3}>
                          <OwnershipMaterialForm<InformationFormValues>
                            inputName="mainOwnership"
                            control={control}
                            options={circleOptions}
                            rules={
                              isNetwork
                                ? {
                                    required: t(
                                      'pooling.form.mainOwnership.networkRequired'
                                    ),
                                  }
                                : undefined
                            }
                          />
                        </VStack>
                        {isScopeEligible && (
                          <OwnershipMaterialForm<InformationFormValues>
                            inputName="ownerships"
                            control={control}
                            isMulti
                            options={coOwnershipOptions}
                          />
                        )}
                      </SimpleGrid>
                    )}
                  </Box>
                </Flex>
              </Box>
              {isScopeEligible && !isNetwork && (
                <OwnershipMaterialForm<InformationFormValues>
                  inputName="ownerships"
                  control={control}
                  isMulti
                  options={coOwnershipOptions}
                />
              )}
            </>
          )}
        </Flex>
        <Box
          w={{ base: '100%', lg: '400px', xl: '480px', '2xl': '560px' }}
          flexShrink={0}
          alignSelf={{ base: 'stretch', lg: 'flex-start' }}
          position={
            categoryColumnSticky ? { base: 'static', lg: 'sticky' } : 'static'
          }
          top={categoryColumnSticky ? { lg: '84px' } : undefined}
        >
          <Field
            w="100%"
            label={t('pooling.form.categories.label')}
            helperText={t('pooling.form.categories.helper')}
          >
            <CategoryPicker />
          </Field>
        </Box>
      </Flex>
    </VStack>
  )
}
