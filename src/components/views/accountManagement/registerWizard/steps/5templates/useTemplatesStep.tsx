import 'swiper/css'

import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { useMutation, useQuery } from '@apollo/client/react'
import {
  Badge,
  Box,
  Button,
  Card,
  Flex,
  Grid,
  Heading,
  IconButton,
  Image,
  Input,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  useBreakpointValue,
} from '@chakra-ui/react'
import { base64ToFile, useImagePlaceholder } from '@utils/image'
import { getShortLanguage } from '@utils/language'
import { randomTrans } from '@utils/random'
import { AnimatePresence, motion } from 'framer-motion'
import { GlobalState, useStateMachine } from 'little-state-machine'
import { useQueryState } from 'nuqs'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPackage, LuSearch, LuX } from 'react-icons/lu'
import { toast } from 'react-toastify'
import { useDebounce } from 'react-use'
import { Swiper, SwiperSlide } from 'swiper/react'

import { useAuth } from '@/auth/useAuth'
import { Heading as HeadingAtom } from '@/components/atoms/Heading'
import { PrevNextNav } from '@/components/molecules/Pager/PrevNextNav'
import { GradientPlaceholder } from '@/components/templates/gradient-placeholder'
import { Field } from '@/components/ui/field'
import { registerWizardDefaultStore } from '@/components/views/accountManagement/registerWizard/registerWizardDefaultStore'
import { useStepWizard } from '@/components/wizard/StepWizardContext'
import {
  CommunicationMode,
  GetMaterialTemplatesDocument,
  GetMaterialTemplatesQuery,
  RegisterWizardHomeViewDocument,
} from '@/graphql/api/generated'
import { useTracking } from '@/hooks/useTracking'
import { useAddFromTemplatesStore } from '@/stores/addFromTemplatesStore'
import { sortCatalogMaterialTemplates } from '@/utils/sortCatalogMaterialTemplates'

import { getFirstErrorStep, getViolationsMap } from '../../errorMapper'

type TemplateEdge = NonNullable<
  NonNullable<GetMaterialTemplatesQuery['templatesMaterials']>['edges']
>[number]

const META = () => {
  const { t } = useTranslation()

  return {
    title: t('register.wizard.templates.title'),
    description: t('register.wizard.templates.description'),
  }
}

export const useTemplatesStep = () => {
  const { t, i18n } = useTranslation()
  const { next, prev, setCurrentStep } = useStepWizard()
  const { captureException, captureEvent } = useTracking()
  const auth = useAuth()

  // All useState hooks first
  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('')

  const {
    availableTemplates,
    selectedTemplates,
    setAllTemplates,
    addTemplate,
    removeTemplate,
    clearSelection,
  } = useAddFromTemplatesStore()

  // Debounce only search term
  useDebounce(() => setDebouncedSearchTerm(searchTerm), 500, [searchTerm])

  const updateTemplates = (
    previousState: GlobalState,
    payload: { selectedTemplateIds: string[] }
  ) => {
    return {
      ...previousState,
      templates: {
        ...(previousState as any).templates,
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
    actions: { updateTemplates, updateErrors, clearAction },
  })

  const { data, loading } = useQuery(GetMaterialTemplatesDocument, {
    variables: {
      searchTerms: debouncedSearchTerm || '',
      // excludeIds: selectedTemplates.map((t) => t.id).join(','),
    },
    notifyOnNetworkStatusChange: false,
  })

  const [createUser, { loading: isSubmitting }] = useMutation(
    RegisterWizardHomeViewDocument
  )
  const [tokenParam] = useQueryState('token')
  const token = tokenParam ?? undefined
  const invitationId = state.invitationId

  const allTemplates = useMemo(() => {
    const nodes =
      data?.templatesMaterials?.edges
        ?.map((edge: TemplateEdge) => edge.node)
        .filter(
          (n): n is NonNullable<typeof n> & { name: string } =>
            Boolean(n) && typeof n?.name === 'string'
        ) ?? []
    return sortCatalogMaterialTemplates(nodes)
  }, [data])

  useEffect(() => {
    if (allTemplates.length > 0) {
      // Only update if templates have actually changed (compare IDs)
      const currentIds = availableTemplates
        .map((t: any) => t.id)
        .sort()
        .join(',')
      const newIds = allTemplates
        .map((t: any) => t.id)
        .sort()
        .join(',')

      if (currentIds !== newIds) {
        setAllTemplates(allTemplates)
      }
    }
  }, [allTemplates]) // setAllTemplates is stable in Zustand

  const isInitialLoading = loading && availableTemplates.length === 0

  const handleSubmit = () => {
    if (state.invitedNetworkSlug) {
      // Safety net: this step must be skipped for network invitations.
      next()
      return
    }

    if (
      !state.credentials.email.trim() ||
      !state.credentials.password ||
      !state.personalInformations.firstname.trim() ||
      !state.personalInformations.lastname.trim()
    ) {
      toast.error(t('register.wizard.templates.error.createUser'))
      return
    }

    // Selection of templates is optional for account creation — allow skipping this step
    const selectedTemplateIds = selectedTemplates.map((t) => t.id)
    actions.updateTemplates({ selectedTemplateIds })

    const { avatar, ...personalInformations } = state.personalInformations
    const { abbreviatedName, ...preferences } = state.preferences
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
            language: getShortLanguage(i18n.language),
            currencySymbol: '€',
          },
          avatar: avatar ? base64ToFile(avatar) : undefined,
          token,
          invitationId: invitationId ?? undefined,
          templateIds: selectedTemplateIds,
        },
      },
      onCompleted: (r) => {
        const createdUser = r.createUser?.user
        if (createdUser) {
          const onSuccess = async () => {
            const loginEmail = state.credentials.email.trim()
            const loginPassword = state.credentials.password

            if (loginEmail !== '' && loginPassword !== '') {
              await auth.signinWithPassword(loginEmail, loginPassword)
            }

            document.body.scrollTop = 0
            document.documentElement.scrollTop = 0
            toast.success(
              randomTrans(t, 'register.toast.success', 4, {
                user: createdUser,
              })
            )
            actions.clearAction()
            clearSelection()
            next()
          }

          void onSuccess().catch(() => {
            toast.error(t('register.wizard.templates.error.createUser'))
          })
        }
      },
      onError: (error) => {
        console.error('[RegisterWizard:Templates] createUser onError', error)
        captureException(error)

        const newErrors = getViolationsMap(error)

        // What went wrong, never what was typed (see usePreferencesStep).
        captureEvent('registration_failed', {
          step: 'templates',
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
            }, 10)
          }
        }

        const firstError = Object.values(newErrors)[0]
        toast.error(
          firstError || t('register.wizard.templates.error.createUser')
        )
      },
    })
  }

  const noImage = useImagePlaceholder('square')

  const isMobile = useBreakpointValue({ base: true, lg: false })

  // Create MotionBox once outside of render loops
  const MotionBox = useMemo(() => motion.create(Box), [])

  const swiperConfig = useMemo(
    () => ({
      spaceBetween: 16,
      slidesPerView: 1.2,
      breakpoints: {
        640: {
          slidesPerView: 2,
          spaceBetween: 16,
        },
      },
      touchStartPreventDefault: false,
      touchMoveStopPropagation: true,
      watchOverflow: true,
      resistance: true,
      resistanceRatio: 0.85,
    }),
    []
  )

  return {
    ...META(),
    right: (
      <Box h="calc(100vh - 80px)" position="sticky" top="0">
        <GradientPlaceholder color1="brand.300" color2="brand.500">
          <Stack h="full" gap="0">
            {/* Hero section */}
            <Stack
              align="center"
              justify="center"
              py="8"
              px="8"
              flex="0 0 auto"
            >
              <LuPackage size={80} color="white" />
              <HeadingAtom size="4xl" color="white" textAlign="center">
                {t('register.wizard.templates.rightPanel.title')}
              </HeadingAtom>
              <Text
                color="white"
                textAlign="center"
                fontSize="md"
                opacity={0.9}
              >
                {t('register.wizard.templates.rightPanel.subtitle')}
              </Text>
            </Stack>

            {/* Selected templates list in transparent container */}
            <Stack
              flex="1"
              gap="4"
              px="6"
              pb="6"
              overflowY="auto"
              css={{
                '&::-webkit-scrollbar': {
                  width: '8px',
                },
                '&::-webkit-scrollbar-track': {
                  background: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: '4px',
                },
                '&::-webkit-scrollbar-thumb': {
                  background: 'rgba(255, 255, 255, 0.3)',
                  borderRadius: '4px',
                },
                '&::-webkit-scrollbar-thumb:hover': {
                  background: 'rgba(255, 255, 255, 0.5)',
                },
              }}
            >
              {/* Header */}
              <Flex
                justify="space-between"
                align="center"
                bg="rgba(255, 255, 255, 0.1)"
                backdropFilter="blur(10px)"
                p="4"
                rounded="xl"
                borderWidth="1px"
                borderColor="rgba(255, 255, 255, 0.2)"
              >
                <Heading size="lg" color="white">
                  {t('register.wizard.templates.selected.title')}
                </Heading>
                <Badge colorPalette="green" size="lg">
                  {selectedTemplates.length}
                </Badge>
              </Flex>

              {/* Grid container */}
              <Stack
                align="center"
                justify="center"
                flex="1"
                gap="3"
                bg="rgba(255, 255, 255, 0.05)"
                backdropFilter="blur(10px)"
                p="4"
                rounded="xl"
                borderWidth="1px"
                borderColor="rgba(255, 255, 255, 0.1)"
              >
                {selectedTemplates.length === 0 ? (
                  <>
                    <LuPackage size={48} color="white" opacity={0.6} />
                    <Text
                      color="white"
                      textAlign="center"
                      fontSize="sm"
                      opacity={0.8}
                    >
                      {t('register.wizard.templates.selected.empty')}
                    </Text>
                  </>
                ) : (
                  <SimpleGrid
                    columns={{ base: 1, sm: 2, md: 3, xl: 4 }}
                    gap="3"
                    w="full"
                  >
                    <AnimatePresence>
                      {selectedTemplates.map((template) => {
                        const imageUrl =
                          template.images?.edges?.[0]?.node?.contentUrl ??
                          noImage

                        return (
                          <MotionBox
                            key={template.id}
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            transition={{
                              duration: 0.2,
                            }}
                          >
                            <Card.Root
                              size="sm"
                              cursor="pointer"
                              onClick={() => removeTemplate(template.id)}
                              bg="rgba(255, 255, 255, 0.15)"
                              backdropFilter="blur(10px)"
                              borderWidth="1px"
                              borderColor="rgba(255, 255, 255, 0.2)"
                              _hover={{
                                bg: 'rgba(255, 100, 100, 0.3)',
                                borderColor: 'rgba(255, 100, 100, 0.5)',
                                transform: 'translateY(-4px)',
                              }}
                              transition="all 0.2s"
                              h="full"
                              position="relative"
                              overflow="hidden"
                            >
                              <Image
                                src={imageUrl}
                                alt={template.name}
                                height="80px"
                                width="100%"
                                objectFit="cover"
                                roundedTop="lg"
                              />
                              <IconButton
                                aria-label="Remove"
                                size="2xs"
                                variant="solid"
                                colorPalette="red"
                                position="absolute"
                                top="2"
                                right="2"
                                bg="rgba(255, 100, 100, 0.9)"
                                backdropFilter="blur(10px)"
                                _hover={{
                                  bg: 'rgba(255, 50, 50, 1)',
                                }}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  removeTemplate(template.id)
                                }}
                              >
                                <LuX />
                              </IconButton>
                              <Card.Body p="2">
                                <Stack gap="1">
                                  <Text
                                    fontWeight="medium"
                                    fontSize="xs"
                                    lineClamp={1}
                                    color="white"
                                  >
                                    {template.name}
                                  </Text>
                                  {template.category && (
                                    <Badge
                                      colorPalette="brand"
                                      size="xs"
                                      width="fit-content"
                                    >
                                      {template.category.name}
                                    </Badge>
                                  )}
                                </Stack>
                              </Card.Body>
                            </Card.Root>
                          </MotionBox>
                        )
                      })}
                    </AnimatePresence>
                  </SimpleGrid>
                )}
              </Stack>

              {/* Clear button */}
              {selectedTemplates.length > 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  color="white"
                  bg="rgba(255, 255, 255, 0.1)"
                  _hover={{
                    bg: 'rgba(255, 100, 100, 0.3)',
                  }}
                  onClick={clearSelection}
                >
                  {t('register.wizard.templates.clearSelection')}
                </Button>
              )}
            </Stack>
          </Stack>
        </GradientPlaceholder>
      </Box>
    ),
    left: (
      <Box
        position={{ base: 'relative', md: 'sticky' }}
        top={{ md: '4' }}
        maxH={{ md: 'calc(100vh - 80px)' }}
        display="flex"
        flexDirection="column"
      >
        <Stack gap="4" flex="0 0 auto">
          {/* Search field */}
          <Field
            label={t('register.wizard.templates.search.label')}
            helperText={t('register.wizard.templates.search.helper')}
          >
            <Input
              size="lg"
              placeholder={t('register.wizard.templates.search.placeholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Box
              position="absolute"
              right="3"
              top="50%"
              transform="translateY(-50%)"
            >
              <LuSearch />
            </Box>
          </Field>

          {/* Available count */}
          <Text fontWeight="medium" color="gray.600">
            {t('register.wizard.templates.availableCount', {
              count: availableTemplates.length,
            })}
          </Text>
        </Stack>

        {/* Scrollable templates grid container */}
        <Box
          flex={{ base: '0 1 auto', md: '1' }}
          overflowY={{ base: 'visible', md: 'auto' }}
          mt="4"
          pr="2"
          maxH={'520px'}
          css={{
            '&::-webkit-scrollbar': {
              width: '8px',
            },
            '&::-webkit-scrollbar-track': {
              background: 'transparent',
            },
            '&::-webkit-scrollbar-thumb': {
              background: 'gray.300',
              borderRadius: '4px',
            },
            '&::-webkit-scrollbar-thumb:hover': {
              background: 'gray.400',
            },
          }}
        >
          {/* Templates grid */}
          {isInitialLoading ? (
            <Flex justify="center" py="12">
              <Spinner size="xl" />
            </Flex>
          ) : availableTemplates.length === 0 && debouncedSearchTerm ? (
            <Card.Root>
              <Card.Body>
                <Stack align="center" gap="4" py="8">
                  <LuPackage size={48} />
                  <Heading size="lg">
                    {t('register.wizard.templates.empty.title')}
                  </Heading>
                  <Text color="gray.500" textAlign="center">
                    {t('register.wizard.templates.empty.description')}
                  </Text>
                </Stack>
              </Card.Body>
            </Card.Root>
          ) : availableTemplates.length === 0 &&
            !debouncedSearchTerm &&
            selectedTemplates.length > 0 ? (
            <Card.Root>
              <Card.Body>
                <Stack align="center" gap="4" py="8">
                  <LuPackage size={48} />
                  <Heading size="lg">
                    {t('register.wizard.templates.allSelected.title')}
                  </Heading>
                  <Text color="gray.500" textAlign="center">
                    {t('register.wizard.templates.allSelected.description')}
                  </Text>
                </Stack>
              </Card.Body>
            </Card.Root>
          ) : isMobile ? (
            <Box>
              <Swiper {...swiperConfig}>
                {availableTemplates.map((template) => {
                  const imageUrl =
                    template.images?.edges?.[0]?.node?.contentUrl ?? noImage

                  return (
                    <SwiperSlide key={template.id}>
                      <Card.Root
                        cursor="pointer"
                        onClick={() => addTemplate(template.id)}
                        _active={{
                          transform: 'scale(0.98)',
                        }}
                        transition="all 0.2s"
                        h="full"
                      >
                        <Image
                          src={imageUrl}
                          alt={template.name}
                          height="120px"
                          width="100%"
                          objectFit="cover"
                          roundedTop="lg"
                        />
                        <Card.Body>
                          <Stack gap="2">
                            <Heading size="sm" lineClamp={1}>
                              {template.name}
                            </Heading>
                            {template.category && (
                              <Badge colorPalette="brand" width="fit-content">
                                {template.category.name}
                              </Badge>
                            )}
                            {(template.brand || template.model) && (
                              <Text fontSize="sm" color="gray.600">
                                {[template.brand, template.model]
                                  .filter(Boolean)
                                  .join(' - ')}
                              </Text>
                            )}
                            {template.description && (
                              <Text
                                fontSize="sm"
                                lineClamp={2}
                                color="gray.500"
                              >
                                {template.description}
                              </Text>
                            )}
                          </Stack>
                        </Card.Body>
                      </Card.Root>
                    </SwiperSlide>
                  )
                })}
              </Swiper>
            </Box>
          ) : (
            <SimpleGrid
              columns={3}
              gap="4"
              opacity={loading ? 0.6 : 1}
              transition="opacity 0.2s"
            >
              <AnimatePresence>
                {availableTemplates.map((template) => {
                  const imageUrl =
                    template.images?.edges?.[0]?.node?.contentUrl ?? noImage

                  return (
                    <MotionBox
                      key={template.id}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      transition={{
                        duration: 0.2,
                      }}
                    >
                      <Card.Root
                        cursor="pointer"
                        onClick={() => addTemplate(template.id)}
                        _hover={{
                          shadow: 'lg',
                          transform: 'translateY(-4px)',
                        }}
                        transition="all 0.2s"
                        h="full"
                      >
                        <Image
                          src={imageUrl}
                          alt={template.name}
                          height="150px"
                          width="100%"
                          objectFit="cover"
                          roundedTop="lg"
                        />
                        <Card.Body>
                          <Stack gap="2">
                            <Heading size="md" lineClamp={1}>
                              {template.name}
                            </Heading>
                            {template.category && (
                              <Badge colorPalette="brand" width="fit-content">
                                {template.category.name}
                              </Badge>
                            )}
                            {(template.brand || template.model) && (
                              <Text fontSize="sm" color="gray.600">
                                {[template.brand, template.model]
                                  .filter(Boolean)
                                  .join(' - ')}
                              </Text>
                            )}
                            {template.description && (
                              <Text
                                fontSize="sm"
                                lineClamp={2}
                                color="gray.500"
                              >
                                {template.description}
                              </Text>
                            )}
                          </Stack>
                        </Card.Body>
                      </Card.Root>
                    </MotionBox>
                  )
                })}
              </AnimatePresence>
            </SimpleGrid>
          )}
        </Box>
      </Box>
    ),
    navigation: (
      <Box
        position="absolute"
        bottom="8"
        left="50%"
        transform="translateX(-50%)"
        zIndex="10"
      >
        <Box
          bg="rgba(255, 255, 255, 0.15)"
          backdropFilter="blur(20px)"
          p="3"
          rounded="2xl"
          borderWidth="1px"
          borderColor="rgba(255, 255, 255, 0.3)"
          shadow="2xl"
        >
          <PrevNextNav
            prev={{
              onClick: prev,
            }}
            next={{
              title: t('register.wizard.templates.submit'),
              onClick: handleSubmit,
              disabled: isSubmitting,
              loading: isSubmitting,
            }}
          />
        </Box>
      </Box>
    ),
  }
}
