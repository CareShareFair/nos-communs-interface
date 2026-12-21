import { useQuery } from '@apollo/client/react'
import {
  Box,
  Card,
  HStack,
  Icon,
  Image,
  Skeleton,
  SkeletonCircle,
  Stack,
  Text,
  Timeline,
  VStack,
} from '@chakra-ui/react'
import { format } from 'date-fns'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuActivity,
  LuArrowLeft,
  LuArrowRight,
  LuChevronRight,
  LuClipboardList,
  LuPackage,
} from 'react-icons/lu'

import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { useColorModeValue } from '@/components/ui/color-mode'
import { usePeriodFilter } from '@/contexts/PeriodFilterContext'
import {
  NetworkActivityTimelineWidgetDocument,
  NetworkActivityTimelineWidgetQuery,
  NetworkActivityTimelineWidgetQueryVariables,
} from '@/graphql/api/generated'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

type TimelineParty = {
  type: 'user' | 'circle'
  iri?: string
  name?: string | null
  imageUrl?: string | null
}

type TimelineItemPayload = {
  id: string
  kind: 'material_created' | 'booking_request_created'
  occurredAt: string
  material?: {
    id?: string
    slug?: string
    name?: string
    imageUrl?: string | null
  }
  booking?: {
    startDate?: string | null
    endDate?: string | null
    priceInEuros?: number | null
  }
  borrower?: TimelineParty | null
  owner?: TimelineParty | null
  creator?: TimelineParty | null
  context?: {
    circleName?: string | null
  }
}

const PAGE_SIZE = 8
const NO_IMAGE_PLACEHOLDER_URL = '/images/no-image-placeholder.png'

export const NetworkActivityTimelineWidget = () => {
  const { t, i18n } = useTranslation()
  const { getCurrentPeriodRange, selectedPeriod } = usePeriodFilter()
  const [page, setPage] = useState(1)

  const period = useMemo(
    () => getCurrentPeriodRange(),
    [getCurrentPeriodRange, selectedPeriod]
  )
  const periodStartIso = period.start.toISOString()
  const periodEndIso = period.end.toISOString()
  const offset = (page - 1) * PAGE_SIZE

  useEffect(() => {
    setPage(1)
  }, [selectedPeriod, periodStartIso, periodEndIso])

  const { data, loading } = useQuery<
    NetworkActivityTimelineWidgetQuery,
    NetworkActivityTimelineWidgetQueryVariables
  >(NetworkActivityTimelineWidgetDocument, {
    fetchPolicy: 'no-cache',
    notifyOnNetworkStatusChange: true,
    variables: {
      period: selectedPeriod,
      periodStart: periodStartIso,
      periodEnd: periodEndIso,
      limit: PAGE_SIZE,
      offset,
    },
  })

  const entries = useMemo<TimelineItemPayload[]>(() => {
    const raw = data?.networkActivityTimeline?.itemsJson
    if (!raw) return []
    try {
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? (parsed as TimelineItemPayload[]) : []
    } catch {
      return []
    }
  }, [data?.networkActivityTimeline?.itemsJson])

  const totalCount = data?.networkActivityTimeline?.totalCount ?? 0
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))

  const dateFormat = i18n.language.startsWith('fr')
    ? 'dd/MM/yyyy HH:mm'
    : 'yyyy-MM-dd HH:mm'
  const dayFormat = i18n.language.startsWith('fr') ? 'dd/MM/yyyy' : 'yyyy-MM-dd'
  const bookingPaidColor = useColorModeValue('orange.600', 'brand.300')
  const bookingFreeColor = useColorModeValue('green.600', 'green.300')
  const currencyFormatter = useMemo(
    () =>
      new Intl.NumberFormat(i18n.language, {
        style: 'currency',
        currency: 'EUR',
      }),
    [i18n.language]
  )

  const getMaterialPath = (slug?: string) =>
    slug ? generatePath(PoolingRoutes.Show, { slug }) : null

  const formatPartyName = (party?: TimelineParty | null) =>
    party?.name?.trim() || t('networks.dashboard.activityTimeline.unknownParty')

  return (
    <Card.Root>
      <Card.Header>
        <Stack gap="1">
          <HStack>
            <Icon as={LuActivity} />
            <Text fontSize="lg" fontWeight="semibold">
              {t('networks.dashboard.activityTimeline.title')}
            </Text>
          </HStack>
          <Text fontSize="sm" color="fg.muted">
            {t('networks.dashboard.activityTimeline.description')}
          </Text>
        </Stack>
      </Card.Header>
      <Card.Body>
        {loading ? (
          <VStack align="stretch" gap="2">
            {Array.from({ length: 4 }).map((_, index) => (
              <HStack key={`timeline-skeleton-${index}`} align="start" gap="3">
                <SkeletonCircle size="5" mt="1" />
                <Stack gap="1" flex="1">
                  <HStack justify="space-between">
                    <Skeleton h="10px" w="55%" />
                    <Skeleton h="8px" w="22%" />
                  </HStack>
                  <Skeleton h="9px" w="75%" />
                  <Skeleton h="9px" w="45%" />
                </Stack>
              </HStack>
            ))}
          </VStack>
        ) : entries.length === 0 ? (
          <Text color="fg.muted">
            {t('networks.dashboard.activityTimeline.empty')}
          </Text>
        ) : (
          <Timeline.Root size="md">
            {entries.map((item) => (
              <Timeline.Item key={item.id}>
                <Timeline.Connector>
                  <Timeline.Separator />
                  <Timeline.Indicator
                    bg="bg.muted"
                    color={
                      item.kind === 'material_created'
                        ? 'orange.solid'
                        : 'teal.solid'
                    }
                  >
                    {item.kind === 'material_created' ? (
                      <LuPackage size={18} />
                    ) : (
                      <LuClipboardList size={18} />
                    )}
                  </Timeline.Indicator>
                </Timeline.Connector>
                <Timeline.Content>
                  <Box
                    bg="bg.subtle"
                    borderWidth="1px"
                    borderColor="border.muted"
                    borderRadius="md"
                    px="3"
                    py="2.5"
                  >
                    <Timeline.Title>
                      <HStack align="start" gap="2" w="full">
                        <HStack
                          gap="2"
                          align="center"
                          flexWrap="wrap"
                          minW="0"
                          flex="1"
                        >
                          <Text as="span" fontSize="sm">
                            {item.kind === 'material_created'
                              ? t(
                                  'networks.dashboard.activityTimeline.events.materialCreated'
                                )
                              : t(
                                  'networks.dashboard.activityTimeline.events.bookingRequested'
                                )}
                          </Text>
                          {item.material?.name ? (
                            <HStack
                              gap="1.5"
                              align="center"
                              minW="0"
                              mb={item.kind === 'material_created' ? '1' : '0'}
                            >
                              {(() => {
                                const isDefaultPlaceholder =
                                  item.kind === 'material_created' &&
                                  !item.material.imageUrl

                                return (
                                  <Box
                                    w="34px"
                                    h="22px"
                                    borderRadius="sm"
                                    overflow="hidden"
                                    bg={
                                      isDefaultPlaceholder
                                        ? 'white'
                                        : 'bg.subtle'
                                    }
                                    flexShrink={0}
                                  >
                                    <Image
                                      src={
                                        item.kind === 'material_created'
                                          ? (item.material.imageUrl ??
                                            NO_IMAGE_PLACEHOLDER_URL)
                                          : (item.material.imageUrl ??
                                            undefined)
                                      }
                                      alt={item.material.name}
                                      w="100%"
                                      h="100%"
                                      objectFit={
                                        isDefaultPlaceholder
                                          ? 'contain'
                                          : 'cover'
                                      }
                                    />
                                  </Box>
                                )
                              })()}
                              {getMaterialPath(item.material.slug) ? (
                                <Text
                                  asChild
                                  color="fg"
                                  textDecoration="underline"
                                  fontSize="sm"
                                  truncate
                                >
                                  <Link
                                    to={getMaterialPath(item.material.slug)!}
                                  >
                                    {item.material.name}
                                  </Link>
                                </Text>
                              ) : (
                                <Text as="span" fontSize="sm" truncate>
                                  {item.material.name}
                                </Text>
                              )}
                            </HStack>
                          ) : null}
                        </HStack>
                        <Text
                          fontSize="xs"
                          color="fg.muted"
                          whiteSpace="nowrap"
                          ml="auto"
                          textAlign="right"
                        >
                          {format(new Date(item.occurredAt), dateFormat)}
                        </Text>
                      </HStack>
                    </Timeline.Title>
                    <Timeline.Description>
                      <VStack align="start" gap="1.5">
                        {item.kind === 'booking_request_created' ? (
                          <HStack gap="2" align="center" flexWrap="wrap">
                            <Avatar
                              size="2xs"
                              src={item.borrower?.imageUrl ?? undefined}
                              name={formatPartyName(item.borrower)}
                            />
                            <Text fontSize="xs" color="fg.muted">
                              {formatPartyName(item.borrower)}
                            </Text>
                            <Text color="fg.subtle" display="inline-flex">
                              <LuChevronRight size={14} />
                            </Text>
                            <Avatar
                              size="2xs"
                              src={item.owner?.imageUrl ?? undefined}
                              name={formatPartyName(item.owner)}
                            />
                            <Text fontSize="xs" color="fg.muted">
                              {formatPartyName(item.owner)}
                            </Text>
                          </HStack>
                        ) : (
                          <>
                            <HStack gap="2" align="center">
                              <Avatar
                                size="2xs"
                                src={item.creator?.imageUrl ?? undefined}
                                name={formatPartyName(item.creator)}
                              />
                              <Text fontSize="xs" color="fg.muted">
                                {t(
                                  'networks.dashboard.activityTimeline.createdBy',
                                  {
                                    creator: formatPartyName(item.creator),
                                  }
                                )}
                              </Text>
                            </HStack>
                            {item.owner ? (
                              <HStack gap="2" align="center">
                                <Avatar
                                  size="2xs"
                                  src={item.owner.imageUrl ?? undefined}
                                  name={formatPartyName(item.owner)}
                                />
                                <Text fontSize="xs" color="fg.muted">
                                  {t(
                                    'networks.dashboard.activityTimeline.ownerLabel',
                                    {
                                      owner: formatPartyName(item.owner),
                                    }
                                  )}
                                </Text>
                              </HStack>
                            ) : null}
                          </>
                        )}
                        {item.booking?.startDate && item.booking?.endDate ? (
                          <Text fontSize="xs" color="fg.muted">
                            {t(
                              'networks.dashboard.activityTimeline.bookingPeriod',
                              {
                                start: format(
                                  new Date(item.booking.startDate),
                                  dayFormat
                                ),
                                end: format(
                                  new Date(item.booking.endDate),
                                  dayFormat
                                ),
                              }
                            )}
                          </Text>
                        ) : null}
                        {item.booking?.priceInEuros !== null &&
                        item.booking?.priceInEuros !== undefined ? (
                          item.booking.priceInEuros === 0 ? (
                            <Text
                              fontSize="xs"
                              color={bookingFreeColor}
                              fontWeight="medium"
                            >
                              {t(
                                'networks.dashboard.activityTimeline.bookingFree'
                              )}
                            </Text>
                          ) : (
                            <Text
                              fontSize="xs"
                              color={bookingPaidColor}
                              fontWeight="bold"
                            >
                              {currencyFormatter.format(
                                item.booking.priceInEuros
                              )}
                            </Text>
                          )
                        ) : null}
                      </VStack>
                    </Timeline.Description>
                  </Box>
                </Timeline.Content>
              </Timeline.Item>
            ))}
          </Timeline.Root>
        )}

        <HStack justify="flex-end" mt="4">
          <Button
            size="xs"
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <LuArrowLeft />
            {t('global:previous')}
          </Button>
          <Text fontSize="xs" color="fg.muted">
            {page} / {totalPages}
          </Text>
          <Button
            size="xs"
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            {t('global:next')}
            <LuArrowRight />
          </Button>
        </HStack>
      </Card.Body>
    </Card.Root>
  )
}
