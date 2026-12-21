import { useQuery } from '@apollo/client/react'
import {
  Box,
  Card,
  HStack,
  Icon,
  Skeleton,
  SkeletonCircle,
  SkeletonText,
  Stack,
  Text,
  VStack,
} from '@chakra-ui/react'
import { format, isWithinInterval } from 'date-fns'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuClock3,
  LuLogIn,
  LuLogOut,
  LuShieldCheck,
  LuUserPlus,
  LuUsers,
} from 'react-icons/lu'

import { Avatar } from '@/components/ui/avatar'
import { Tooltip } from '@/components/ui/tooltip'
import { usePeriodFilter } from '@/contexts/PeriodFilterContext'
import {
  NetworkMembersActivityWidgetDocument,
  NetworkMembersActivityWidgetQuery,
  NetworkMembersActivityWidgetQueryVariables,
} from '@/graphql/api/generated'

type ActivityRow = {
  id: string
  source: 'network' | 'community'
  sourceName: string
  sourceLogoUrl?: string | null
  status: string
  createdAt: string
  updatedAt: string
  permission: string
  user: {
    fullname?: string | null
    email?: string | null
    avatarUrl?: string | null
  }
}

const getAction = (
  row: ActivityRow,
  periodStart: Date,
  periodEnd: Date
):
  | 'joined'
  | 'invited'
  | 'left'
  | 'roleUpdated'
  | 'membershipUpdated'
  | 'pending' => {
  const createdAt = new Date(row.createdAt)
  const createdInPeriod =
    periodStart <= periodEnd &&
    isWithinInterval(createdAt, { start: periodStart, end: periodEnd })

  if (row.status === 'pending') return 'pending'
  if (row.status === 'invited') return 'invited'
  if (
    ['left', 'kicked', 'cancelled', 'rejected', 'refused'].includes(row.status)
  )
    return 'left'
  if (['ok', 'accepted'].includes(row.status) && createdInPeriod)
    return 'joined'
  if (['ok', 'accepted'].includes(row.status)) return 'roleUpdated'

  return 'membershipUpdated'
}

const getActionIcon = (
  action: ReturnType<typeof getAction>
): {
  icon: typeof LuUsers
  color: string
} => {
  switch (action) {
    case 'joined':
      return { icon: LuLogIn, color: 'green.500' }
    case 'invited':
      return { icon: LuUserPlus, color: 'blue.500' }
    case 'left':
      return { icon: LuLogOut, color: 'red.500' }
    case 'roleUpdated':
      return { icon: LuShieldCheck, color: 'purple.500' }
    case 'pending':
      return { icon: LuClock3, color: 'orange.500' }
    default:
      return { icon: LuUsers, color: 'gray.500' }
  }
}

export const NetworkMembersActivityWidget = ({
  networkSlug,
  circleSlugs,
}: {
  networkSlug: string
  circleSlugs: string[]
}) => {
  const { t } = useTranslation()
  const { getCurrentPeriodRange } = usePeriodFilter()

  const periodRange = getCurrentPeriodRange()
  const dateFilter = useMemo(
    () => [
      {
        after: periodRange.start.toISOString(),
        before: periodRange.end.toISOString(),
      },
    ],
    [periodRange.end, periodRange.start]
  )

  const { data, loading } = useQuery<
    NetworkMembersActivityWidgetQuery,
    NetworkMembersActivityWidgetQueryVariables
  >(NetworkMembersActivityWidgetDocument, {
    variables: {
      networkSlug,
      circleSlugs,
      networkUpdatedAt: dateFilter,
      circleUpdatedAt: dateFilter,
      networkFirst: 300,
      circleFirst: 500,
    },
  })

  const rows = useMemo<ActivityRow[]>(() => {
    const networkRows =
      data?.networkMemberships?.edges
        ?.map((edge) => edge?.node)
        .filter((node): node is NonNullable<typeof node> => Boolean(node))
        .map((node) => ({
          id: `network-${node.id}`,
          source: 'network' as const,
          sourceName: node.network?.name ?? '',
          sourceLogoUrl: node.network?.squareIcon?.contentUrl ?? null,
          status: node.status,
          createdAt: node.createdAt ?? '',
          updatedAt: node.updatedAt ?? node.createdAt ?? '',
          permission: node.permission,
          user: {
            fullname: node.user?.fullname,
            email: node.user?.email,
            avatarUrl: node.user?.avatar?.contentUrl,
          },
        })) ?? []

    const communityRows =
      data?.circleMemberships?.edges
        ?.map((edge) => edge?.node)
        .filter((node): node is NonNullable<typeof node> => Boolean(node))
        .map((node) => ({
          id: `community-${node.id}`,
          source: 'community' as const,
          sourceName: node.circle?.name ?? '',
          sourceLogoUrl: node.circle?.logo?.contentUrl ?? null,
          status: node.status,
          createdAt: node.createdAt ?? '',
          updatedAt: node.updatedAt ?? node.createdAt ?? '',
          permission: node.permission,
          user: {
            fullname: node.user?.fullname,
            email: node.user?.email,
            avatarUrl: node.user?.avatar?.contentUrl,
          },
        })) ?? []

    return [...networkRows, ...communityRows]
      .filter((row) => row.updatedAt !== '')
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      )
  }, [data?.circleMemberships?.edges, data?.networkMemberships?.edges])

  return (
    <Card.Root>
      <Card.Body>
        <Stack gap="4">
          <HStack justify="space-between" align="center">
            <HStack>
              <Icon as={LuUsers} />
              <Text fontWeight="medium">
                {t('networks.dashboard.membersActivity.title')}
              </Text>
            </HStack>
          </HStack>

          {loading ? (
            <VStack
              align="stretch"
              gap="2"
              maxH="570px"
              overflowY="auto"
              pr="1"
            >
              {Array.from({ length: 4 }).map((_, index) => (
                <HStack
                  key={`members-activity-skeleton-${index}`}
                  justify="space-between"
                  p="3"
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.muted"
                  borderRadius="md"
                  align="start"
                >
                  <HStack align="start" gap="3" flex="1">
                    <SkeletonCircle size="8" />
                    <Stack gap="2" flex="1">
                      <Skeleton height="12px" width="40%" />
                      <HStack gap="2">
                        <SkeletonCircle size="4" />
                        <Skeleton height="10px" width="50%" />
                      </HStack>
                    </Stack>
                  </HStack>
                  <Stack gap="2" align="end" minW="90px">
                    <Skeleton height="18px" width="70px" borderRadius="full" />
                    <SkeletonText noOfLines={1} width="90px" />
                  </Stack>
                </HStack>
              ))}
            </VStack>
          ) : rows.length === 0 ? (
            <Text color="fg.muted">
              {t('networks.dashboard.membersActivity.empty')}
            </Text>
          ) : (
            <VStack
              align="stretch"
              gap="2"
              maxH="570px"
              overflowY="auto"
              pr="1"
            >
              {rows.map((row) => {
                const action = getAction(
                  row,
                  periodRange.start,
                  periodRange.end
                )
                const actionIcon = getActionIcon(action)
                return (
                  <HStack
                    key={row.id}
                    justify="space-between"
                    p="3"
                    bg="bg.subtle"
                    borderWidth="1px"
                    borderColor="border.muted"
                    borderRadius="md"
                    align="start"
                  >
                    <HStack align="start" gap="3">
                      <Avatar
                        size="sm"
                        src={row.user.avatarUrl ?? undefined}
                        name={row.user.fullname ?? row.user.email ?? ''}
                      />
                      <Stack gap="1">
                        <Text fontSize="sm" fontWeight="medium">
                          {row.user.fullname || row.user.email}
                        </Text>
                        <HStack gap="2">
                          <Avatar
                            size="2xs"
                            src={row.sourceLogoUrl ?? undefined}
                            name={row.sourceName}
                          />
                          <Text fontSize="xs" color="fg.muted">
                            {row.source === 'network'
                              ? t(
                                  'networks.dashboard.membersActivity.networkLabel',
                                  {
                                    name: row.sourceName,
                                  }
                                )
                              : t(
                                  'networks.dashboard.membersActivity.communityLabel',
                                  {
                                    name: row.sourceName,
                                  }
                                )}
                          </Text>
                        </HStack>
                      </Stack>
                    </HStack>

                    <Stack gap="1" align="end">
                      <Tooltip
                        content={t(
                          `networks.dashboard.membersActivity.actions.${action}`
                        )}
                        showArrow
                      >
                        <Box
                          borderWidth="1px"
                          borderColor="border.muted"
                          borderRadius="full"
                          p="1"
                          lineHeight={0}
                        >
                          <Icon as={actionIcon.icon} color={actionIcon.color} />
                        </Box>
                      </Tooltip>
                      <Text fontSize="xs" color="fg.muted">
                        {format(new Date(row.updatedAt), 'dd/MM/yyyy HH:mm')}
                      </Text>
                    </Stack>
                  </HStack>
                )
              })}
            </VStack>
          )}
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
