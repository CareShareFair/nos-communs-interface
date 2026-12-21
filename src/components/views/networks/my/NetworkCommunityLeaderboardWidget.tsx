import { useQuery } from '@apollo/client/react'
import {
  Badge,
  Box,
  Card,
  HStack,
  Icon,
  Skeleton,
  Stack,
  Text,
} from '@chakra-ui/react'
import { keyframes } from '@emotion/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuMedal, LuTrophy } from 'react-icons/lu'

import { usePeriodFilter } from '@/contexts/PeriodFilterContext'
import {
  NetworkCommunityLeaderboardWidgetDocument,
  NetworkCommunityLeaderboardWidgetQuery,
  NetworkCommunityLeaderboardWidgetQueryVariables,
} from '@/graphql/api/generated'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

import type { CommunityLeaderboardItem } from './leaderboardActivity.model'
import {
  buildBreakdownText,
  formatScore,
  getRankLabelKey,
  getRankVisual,
  goldConfettiParticles,
  parseLeaderboardItems,
} from './leaderboardActivity.model'

const confettiPop = keyframes`
  0% {
    transform: translate3d(0, 16px, 0) scale(0.4) rotate(0deg);
    opacity: 0;
  }
  6% {
    opacity: 0.45;
  }
  14% {
    transform: translate3d(0, -8px, 0) scale(1) rotate(100deg);
    opacity: 0.2;
  }
  22% {
    transform: translate3d(0, -18px, 0) scale(0.8) rotate(160deg);
    opacity: 0;
  }
  100% {
    transform: translate3d(0, -18px, 0) scale(0.8) rotate(160deg);
    opacity: 0;
  }
`

export const NetworkCommunityLeaderboardWidget = () => {
  const { t } = useTranslation()
  const { getCurrentPeriodRange, selectedPeriod } = usePeriodFilter()
  const period = useMemo(
    () => getCurrentPeriodRange(),
    [getCurrentPeriodRange, selectedPeriod]
  )

  const variables = useMemo<NetworkCommunityLeaderboardWidgetQueryVariables>(
    () => ({
      period: 'custom',
      periodStart: period.start.toISOString(),
      periodEnd: period.end.toISOString(),
      limit: 3,
    }),
    [period.end, period.start]
  )

  const { data, loading } = useQuery<
    NetworkCommunityLeaderboardWidgetQuery,
    NetworkCommunityLeaderboardWidgetQueryVariables
  >(NetworkCommunityLeaderboardWidgetDocument, {
    variables,
    fetchPolicy: 'cache-and-network',
  })

  const items = useMemo(
    () =>
      parseLeaderboardItems<CommunityLeaderboardItem>(
        data?.networkCommunityLeaderboard?.itemsJson
      ),
    [data?.networkCommunityLeaderboard?.itemsJson]
  )

  const showInitialSkeleton = loading && data === undefined
  const hasPositiveScore = items.some((item) => (item.score ?? 0) > 0)

  return (
    <Card.Root>
      <Card.Header>
        <Stack gap="1">
          <HStack>
            <Icon as={LuTrophy} />
            <Text fontSize="lg" fontWeight="semibold">
              {t('networks.dashboard.communityLeaderboard.title')}
            </Text>
          </HStack>
          <Text fontSize="sm" color="fg.muted">
            {t('networks.dashboard.communityLeaderboard.description')}
          </Text>
        </Stack>
      </Card.Header>
      <Card.Body>
        {showInitialSkeleton ? (
          <Stack gap="3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={`leaderboard-skeleton-${index}`} h="68px" />
            ))}
          </Stack>
        ) : items.length === 0 || !hasPositiveScore ? (
          <Text color="fg.muted">
            {t('networks.dashboard.communityLeaderboard.emptyNoActivity')}
          </Text>
        ) : (
          <Stack gap="3">
            {items.map((item, index) =>
              (() => {
                const rank = index + 1
                const visual = getRankVisual(rank)
                const breakdownText = buildBreakdownText(item, t)
                const communityPath = item.circleSlug
                  ? generatePath(CommunitiesRoutes.Show, {
                      slug: item.circleSlug,
                    })
                  : null
                return (
                  <Stack
                    key={`${item.circleId ?? item.circleSlug ?? index}`}
                    gap="2"
                    p="3"
                    position="relative"
                    overflow="hidden"
                    borderWidth="1px"
                    borderColor="border"
                    borderLeftWidth="4px"
                    borderLeftColor={visual.borderColor}
                    borderRadius="md"
                    bg={visual.bg}
                  >
                    {rank === 1 ? (
                      <Box
                        position="absolute"
                        inset="0"
                        pointerEvents="none"
                        zIndex={0}
                      >
                        {goldConfettiParticles.map(
                          (particle, particleIndex) => (
                            <Box
                              key={`gold-confetti-${particleIndex}`}
                              position="absolute"
                              left={particle.left}
                              top={particle.top}
                              w={particle.size}
                              h={particle.size}
                              borderRadius="2px"
                              bg="brand.400"
                              opacity={0}
                              animation={`${confettiPop} 10s linear infinite`}
                              animationDelay={particle.delay}
                              transformOrigin="center"
                            />
                          )
                        )}
                      </Box>
                    ) : null}
                    <HStack
                      justify="space-between"
                      align="start"
                      position="relative"
                      zIndex={1}
                    >
                      <Stack gap="1">
                        <HStack gap="2">
                          <Icon as={LuMedal} color={visual.medalColor} />
                          <Badge
                            variant="outline"
                            alignSelf="flex-start"
                            fontSize="sm"
                            bg="transparent"
                            borderColor={visual.badgeColor}
                            color={visual.badgeColor}
                          >
                            {t(getRankLabelKey(rank))}
                          </Badge>
                        </HStack>
                        {communityPath ? (
                          <Text
                            asChild
                            fontSize="md"
                            fontWeight="semibold"
                            textDecoration="underline"
                            textUnderlineOffset="2px"
                            _hover={{ color: 'fg.emphasized' }}
                          >
                            <Link to={communityPath}>
                              {item.circleName ??
                                t(
                                  'networks.dashboard.communityLeaderboard.unknownCommunity'
                                )}
                            </Link>
                          </Text>
                        ) : (
                          <Text fontSize="md" fontWeight="semibold">
                            {item.circleName ??
                              t(
                                'networks.dashboard.communityLeaderboard.unknownCommunity'
                              )}
                          </Text>
                        )}
                      </Stack>
                      <Text
                        fontSize="3xl"
                        fontWeight="bold"
                        lineHeight="1"
                        whiteSpace="nowrap"
                        flexShrink={0}
                      >
                        {t('networks.leaderboard.points', {
                          score: formatScore(item.score),
                        })}
                      </Text>
                    </HStack>

                    {breakdownText ? (
                      <Text
                        fontSize="xs"
                        color="fg.muted"
                        position="relative"
                        zIndex={1}
                      >
                        {breakdownText}
                      </Text>
                    ) : null}
                  </Stack>
                )
              })()
            )}
          </Stack>
        )}
      </Card.Body>
    </Card.Root>
  )
}
