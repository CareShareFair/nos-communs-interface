import { useQuery } from '@apollo/client/react'
import {
  Box,
  Button,
  Container,
  Flex,
  Grid,
  GridItem,
  HStack,
  Icon,
  Image,
  NativeSelect,
  SimpleGrid,
  Tabs,
  Text,
  VStack,
} from '@chakra-ui/react'
import { format } from 'date-fns'
import { useQueryState } from 'nuqs'
import React, { useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { FaLocationCrosshairs } from 'react-icons/fa6'
import {
  FiHome,
  FiImage,
  FiMessageCircle,
  FiPackage,
  FiToggleLeft,
  FiTool,
} from 'react-icons/fi'
import { LuHistory, LuPower, LuPowerOff, LuSparkles } from 'react-icons/lu'

import { InstanceStatusBadge } from '@/components/atoms/Badge/Material/InstanceStatusBadge'
import { StatusBadge } from '@/components/atoms/Badge/Material/StatusBadge'
import { H2 } from '@/components/atoms/Heading'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { UpdateMaintenanceDialog } from '@/components/molecules/Form/Pooling/Material/Maintenance/UpdateMaintenanceDialog'
import {
  BreadcrumbCurrentLink,
  BreadcrumbLink,
  BreadcrumbRoot,
} from '@/components/ui/breadcrumb'
import { useColorModeValue } from '@/components/ui/color-mode'
import { EmptyState } from '@/components/ui/empty-state'
import { Field } from '@/components/ui/field'
import { Tooltip } from '@/components/ui/tooltip'
import { MaterialLabelsDialog } from '@/domain/labels/MaterialLabelsDialog'
import {
  MaterialMaintenanceLogBookDocument,
  type MaterialMaintenanceLogBookQuery,
  type MaterialMaintenanceLogBookQueryVariables,
} from '@/graphql/api/generated'
import { useContextualPath } from '@/hooks/useContextualPath'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link as RouterLink, useParams } from '@/routing'
import { dateFnsLocaleByAppLocale } from '@/utils/date'

import { CustomFieldsSummary } from './CustomFieldsSummary'
import { EventCard } from './events/EventCard'
import { MaintenanceSummaryCard } from './MaintenanceSummaryCard'
import { MaterialLogBookAddonsPanel } from './MaterialLogBookAddonsPanel'
import { useLogBookQuickActions } from './useLogBookQuickActions'

type EventType = 'message' | 'booking' | 'status'

export const MaterialMaintenanceLogBookView = () => {
  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const dateFnsLocale = dateFnsLocaleByAppLocale(locale)

  const formatSummaryDate = useCallback(
    (iso: string) => {
      const d = new Date(iso)
      if (Number.isNaN(d.getTime())) {
        return iso
      }
      return new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
      }).format(d)
    },
    [locale]
  )
  const params = useParams<{ slug?: string; materialSlug?: string }>()
  const materialSlug = params.materialSlug ?? params.slug
  const { generateContextualPath } = useContextualPath()
  const [instanceIdFromUrl, setInstanceId] = useQueryState('instance')
  const cardBg = useColorModeValue('white', 'gray.800')
  const textColor = useColorModeValue('gray.700', 'gray.200')
  const mutedTextColor = useColorModeValue('gray.600', 'gray.400')
  const iconColor = useColorModeValue('brand.600', 'brand.400')
  const timelineBg = useColorModeValue('gray.200', 'gray.600')
  const eventCardBg = useColorModeValue('gray.50', 'gray.700')
  const notesBoxBg = useColorModeValue('gray.50', 'gray.700')
  const noImageBg = useColorModeValue('gray.100', 'gray.700')

  const materialIri = generatePath(PoolingRoutes.IRI, { slug: materialSlug! })

  const { data, fetchMore } = useQuery<
    MaterialMaintenanceLogBookQuery,
    MaterialMaintenanceLogBookQueryVariables
  >(MaterialMaintenanceLogBookDocument, {
    variables: {
      id: materialIri,
      first: 5,
    },
  })

  const material = data?.material
  const materialImage = material?.images?.edges?.[0]?.node?.contentUrl

  const instances = useMemo(
    () =>
      material?.instances?.edges
        ?.map((e) => e.node)
        .filter((n): n is NonNullable<typeof n> => n != null) ?? [],
    [material?.instances]
  )

  const stockOnlyMode = !!material?.stockOnlyMode

  /** Stock-only materials share one logical log book (first instance), not per-unit tracking */
  const isMultiInstance =
    !!material?.instanceManagementEnabled &&
    !stockOnlyMode &&
    instances.length > 1

  const selectedInstance = useMemo(() => {
    if (instanceIdFromUrl) {
      const found = instances.find((i) => i.id === instanceIdFromUrl)
      if (found) return found
    }
    return instances[0] ?? null
  }, [instances, instanceIdFromUrl])

  const handleInstanceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    void setInstanceId(e.target.value, { history: 'push' })
  }

  const maintenance = selectedInstance?.maintenance
  const quickActions = useLogBookQuickActions({
    instanceId: selectedInstance?.id ?? '',
    status: selectedInstance?.status,
    maintenanceId: maintenance?.id,
  })
  const preciseLocation = selectedInstance?.preciseLocation
  const instanceEvents = selectedInstance?.events

  const handleLoadMore = () => {
    if (!instanceEvents?.pageInfo?.hasNextPage || !selectedInstance?.id) return

    fetchMore({
      variables: {
        after: instanceEvents.pageInfo.endCursor,
      },
      updateQuery: (prev, { fetchMoreResult }) => {
        if (!fetchMoreResult?.material?.instances || !prev.material?.instances)
          return prev

        const prevEdges = prev.material.instances.edges ?? []
        const nextEdges = fetchMoreResult.material.instances.edges ?? []
        const selectedId = selectedInstance.id

        const mergedEdges = prevEdges.map((edge) => {
          const node = edge?.node
          if (!node || node.id !== selectedId) return edge

          const nextEdge = nextEdges.find((e) => e?.node?.id === selectedId)
          const nextEvents = nextEdge?.node?.events
          if (!nextEvents) return edge

          return {
            ...edge,
            node: {
              ...node,
              events: {
                ...node.events,
                edges: [
                  ...(node.events?.edges ?? []),
                  ...(nextEvents.edges ?? []),
                ],
                pageInfo: nextEvents.pageInfo,
              },
            },
          }
        })

        return {
          ...prev,
          material: {
            ...prev.material,
            instances: {
              ...prev.material.instances,
              edges: mergedEdges,
            },
          },
        }
      },
    })
  }

  const hasMore = instanceEvents?.pageInfo?.hasNextPage

  const getEventIcon = (type: EventType) => {
    switch (type) {
      case 'message':
        return FiMessageCircle
      case 'booking':
        return FiPackage
      case 'status':
        return FiToggleLeft
      default:
        return FiMessageCircle
    }
  }

  const green = useColorModeValue('green.500', 'green.500')
  const yellow = useColorModeValue('brand.500', 'brand.500')
  const purple = useColorModeValue('purple.500', 'purple.500')
  const gray = useColorModeValue('gray.500', 'gray.500')

  const getEventColor = (type: EventType) => {
    switch (type) {
      case 'message':
        return green
      case 'booking':
        return yellow
      case 'status':
        return purple
      default:
        return gray
    }
  }

  const events =
    instanceEvents?.edges
      ?.filter((edge) => edge.node !== null && edge.node !== undefined)
      ?.map((event) => event.node!) || []

  if (!material) {
    return <FullScreenLoader />
  }

  return (
    <>
      <Meta title={t('pooling.logBook.meta.title', { material })} />

      <Container maxW="container.xl">
        <BreadcrumbRoot py={2} color={iconColor}>
          <BreadcrumbLink asChild>
            <RouterLink to="/">
              <FiHome />
            </RouterLink>
          </BreadcrumbLink>
          <BreadcrumbLink asChild>
            <RouterLink to={generateContextualPath('materials')}>
              {t('menu.my.materials')}
            </RouterLink>
          </BreadcrumbLink>{' '}
          <BreadcrumbLink asChild>
            <RouterLink
              to={generateContextualPath('materialShow', {
                materialSlug: materialSlug!,
              })}
            >
              {material.name}
            </RouterLink>
          </BreadcrumbLink>{' '}
          <BreadcrumbCurrentLink>
            {t('menu.my.material.logBook')}
          </BreadcrumbCurrentLink>
        </BreadcrumbRoot>

        <Grid
          templateColumns={{ base: '1fr', md: 'repeat(4, 1fr)' }}
          gap={6}
          mt={6}
        >
          <GridItem colSpan={{ base: 1, md: 3 }}>
            <Box bg={cardBg} borderRadius="lg" boxShadow="sm" p={6} mb={6}>
              <Flex
                direction={{ base: 'column', sm: 'row' }}
                alignItems={{ base: 'start', sm: 'center' }}
                mb={6}
                gap={4}
              >
                {materialImage ? (
                  <Box
                    width={{ base: '100%', sm: '150px' }}
                    height={{ base: '200px', sm: '150px' }}
                    borderRadius="md"
                    overflow="hidden"
                    flexShrink={0}
                  >
                    <Image
                      src={materialImage}
                      alt={material.name}
                      width="100%"
                      height="100%"
                      objectFit="cover"
                    />
                  </Box>
                ) : (
                  <Flex
                    width={{ base: '100%', sm: '150px' }}
                    height={{ base: '200px', sm: '150px' }}
                    borderRadius="md"
                    bg={noImageBg}
                    alignItems="center"
                    justifyContent="center"
                    flexShrink={0}
                  >
                    <Icon as={FiImage} fontSize="4xl" color={mutedTextColor} />
                  </Flex>
                )}

                <Box flex="1">
                  <Text
                    textStyle={{ base: 'sm', md: 'md' }}
                    fontWeight="medium"
                    color="colorPalette.fg"
                  >
                    {t('pooling.logBook.title')}
                  </Text>
                  <H2>
                    {material.name}
                    <StatusBadge
                      status={
                        material.status as 'published' | 'draft' | 'paused'
                      }
                    />
                  </H2>

                  {selectedInstance &&
                    (isMultiInstance ||
                      instances.length === 1 ||
                      stockOnlyMode) && (
                      <HStack
                        mt={3}
                        align="flex-end"
                        gap={3}
                        flexWrap="wrap"
                        alignItems="center"
                      >
                        {isMultiInstance && (
                          <Field
                            label={t('pooling.logBook.instanceSelector.label')}
                            w="100%"
                            maxW="320px"
                          >
                            <NativeSelect.Root size="sm" w="100%" minW={0}>
                              <NativeSelect.Field
                                value={selectedInstance?.id ?? ''}
                                onChange={handleInstanceChange}
                              >
                                {instances.map((inst) => {
                                  const label = inst.serialNumber || inst.id
                                  const displayLabel =
                                    label.length > 45
                                      ? `${label.slice(0, 42)}…`
                                      : label
                                  return (
                                    <option
                                      key={inst.id}
                                      value={inst.id}
                                      title={label}
                                    >
                                      {displayLabel}
                                    </option>
                                  )
                                })}
                              </NativeSelect.Field>
                              <NativeSelect.Indicator />
                            </NativeSelect.Root>
                          </Field>
                        )}
                        <Field
                          label={t('pooling.logBook.instanceStatus.label')}
                        >
                          <InstanceStatusBadge
                            status={selectedInstance?.status ?? 'available'}
                          />
                        </Field>
                      </HStack>
                    )}

                  <SimpleGrid columns={{ base: 1, md: 2 }} gap={6} my={3}>
                    <Tooltip
                      content={t('pooling.logBook.preciseLocation.label')}
                    >
                      <Flex alignItems="center" gap={2}>
                        <Icon as={FaLocationCrosshairs} color={iconColor} />
                        {preciseLocation ? (
                          <Text color={textColor}>{preciseLocation}</Text>
                        ) : (
                          <Text color={mutedTextColor} fontStyle="italic">
                            {t('pooling.logBook.preciseLocation.unknown')}
                          </Text>
                        )}
                      </Flex>
                    </Tooltip>

                    <Tooltip content={t('pooling.logBook.condition.label')}>
                      <Flex alignItems="center" gap={2}>
                        <Icon as={FiTool} color={iconColor} />
                        {maintenance?.condition ? (
                          <Text color={textColor}>{maintenance.condition}</Text>
                        ) : (
                          <Text color={mutedTextColor} fontStyle="italic">
                            {t('pooling.logBook.condition.unknown')}
                          </Text>
                        )}
                      </Flex>
                    </Tooltip>
                  </SimpleGrid>
                </Box>
              </Flex>

              <Box>
                <HStack mb={2}>
                  <Icon as={FiMessageCircle} color={iconColor} />
                  <Text fontWeight="bold" color={textColor}>
                    {t('pooling.logBook.notes')}
                  </Text>
                </HStack>
                <Box
                  p={4}
                  bg={notesBoxBg}
                  borderRadius="md"
                  whiteSpace="pre-wrap"
                  color={textColor}
                >
                  {maintenance?.notes || t('pooling.logBook.no_notes')}
                </Box>
              </Box>
              <CustomFieldsSummary customFields={material.customFields} />
            </Box>
          </GridItem>

          <GridItem colSpan={1} gap={4}>
            <Flex gap={4} direction="column" alignItems="stretch">
              {selectedInstance && (
                <UpdateMaintenanceDialog
                  instanceId={selectedInstance.id}
                  secondaryActionsBusy={quickActions.loading}
                  secondaryActions={[
                    {
                      key: 'toggleStatus',
                      label: quickActions.isOutOfService
                        ? t('pooling.logBook.quickActions.activate')
                        : t('pooling.logBook.quickActions.deactivate'),
                      icon: quickActions.isOutOfService ? (
                        <LuPower />
                      ) : (
                        <LuPowerOff />
                      ),
                      onClick: quickActions.toggleStatus,
                    },
                    {
                      key: 'markCleaned',
                      label: t('pooling.logBook.quickActions.markCleaned'),
                      icon: <LuSparkles />,
                      onClick: quickActions.markCleaned,
                    },
                  ]}
                  defaultValues={{
                    maintenance: maintenance
                      ? {
                          ...(maintenance.id && { id: maintenance.id }),
                          condition: maintenance.condition ?? undefined,
                          notes: maintenance.notes ?? undefined,
                          lastTechnicalCheck:
                            maintenance.lastTechnicalCheck ?? undefined,
                          nextScheduledCheck:
                            maintenance.nextScheduledCheck ?? undefined,
                          lastCleaningAt:
                            maintenance.lastCleaningAt ?? undefined,
                          cleaningFrequencyDays:
                            maintenance.cleaningFrequencyDays ?? undefined,
                        }
                      : undefined,
                    preciseLocation: preciseLocation ?? undefined,
                    status: selectedInstance.status ?? undefined,
                    purchasePriceInCents:
                      selectedInstance.purchasePriceInCents ?? undefined,
                    acquiredAt: selectedInstance.acquiredAt ?? undefined,
                  }}
                />
              )}
              <MaterialLabelsDialog
                materialSlug={materialSlug!}
                materialName={material.name}
                instances={instances}
                showUnits={
                  !!material.instanceManagementEnabled && !stockOnlyMode
                }
              />
              <MaintenanceSummaryCard
                lastTechnicalCheck={maintenance?.lastTechnicalCheck}
                nextScheduledCheck={maintenance?.nextScheduledCheck}
                purchasePriceInCents={selectedInstance?.purchasePriceInCents}
                acquiredAt={selectedInstance?.acquiredAt}
                lastCleaningAt={maintenance?.lastCleaningAt}
                nextCleaningDueAt={maintenance?.nextCleaningDueAt}
                cleaningFrequencyDays={maintenance?.cleaningFrequencyDays}
                formatDate={formatSummaryDate}
              />
            </Flex>
          </GridItem>
        </Grid>

        <Box bg={cardBg} borderRadius="lg" boxShadow="sm" p={6} mb={6}>
          <Tabs.Root defaultValue="events" variant="line">
            <Tabs.List mb={4}>
              <Tabs.Trigger value="events">
                {t('pooling.logBook.event_history.title')}
              </Tabs.Trigger>
              <Tabs.Trigger value="addons">
                {t('pooling.logBook.addons.tab')}
              </Tabs.Trigger>
            </Tabs.List>
            <Tabs.Content value="events">
              {events.length === 0 ? (
                <EmptyState
                  title={t('pooling.logBook.event_history.no_events.title')}
                  description={t(
                    'pooling.logBook.event_history.no_events.description'
                  )}
                  icon={<LuHistory />}
                />
              ) : (
                <Box pos="relative">
                  <H2 mb={6}>{t('pooling.logBook.event_history.title')}</H2>
                  <Box
                    pos="absolute"
                    width="2px"
                    left="16px"
                    top="36px"
                    bottom="0"
                    bg={timelineBg}
                    zIndex="1"
                  />

                  <VStack gap={0} align="stretch">
                    {events.map((event, index) => (
                      <Box
                        key={event.id}
                        pos="relative"
                        mb={index < events.length - 1 ? 6 : 0}
                      >
                        <Flex
                          position="absolute"
                          left="0"
                          top="0"
                          width="34px"
                          height="34px"
                          borderRadius="full"
                          bg={getEventColor(event.type as EventType)}
                          color="white"
                          align="center"
                          justify="center"
                          zIndex="2"
                        >
                          <Icon as={getEventIcon(event.type as EventType)} />
                        </Flex>

                        <Box ml={12} bg={eventCardBg} p={4} borderRadius="md">
                          <Flex justify="space-between" mb={2}>
                            <Text fontWeight="bold" color={textColor}>
                              {t('pooling.logBook.events.title', {
                                context: event.type,
                              })}
                            </Text>
                            {event.createdAt && (
                              <Text color={mutedTextColor} fontSize="sm">
                                {format(
                                  new Date(event.createdAt),
                                  locale === 'fr'
                                    ? 'EEE PP HH:mm'
                                    : 'EEE, PP p',
                                  { locale: dateFnsLocale }
                                )}
                              </Text>
                            )}
                          </Flex>

                          <EventCard event={event} />
                        </Box>
                      </Box>
                    ))}
                  </VStack>

                  {hasMore && (
                    <Flex justifyContent="center" mt={6}>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleLoadMore}
                      >
                        {t('global:loadMore')}
                      </Button>
                    </Flex>
                  )}
                </Box>
              )}
            </Tabs.Content>
            <Tabs.Content value="addons">
              <MaterialLogBookAddonsPanel materialId={materialIri} />
            </Tabs.Content>
          </Tabs.Root>
        </Box>
      </Container>
    </>
  )
}
