import { useQuery } from '@apollo/client/react'
import { Card, HStack, Icon, Skeleton, Stack, Text } from '@chakra-ui/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuMedal, LuTrophy } from 'react-icons/lu'

import { Avatar } from '@/components/ui/avatar'
import {
  NetworkMemberLeaderboardCardDocument,
  NetworkMemberLeaderboardCardQuery,
  NetworkMemberLeaderboardCardQueryVariables,
} from '@/graphql/api/generated'

import type { MemberLeaderboardItem } from './leaderboardActivity.model'
import {
  buildBreakdownText,
  formatScore,
  getRankLabelKey,
  getRankVisual,
  parseLeaderboardItems,
} from './leaderboardActivity.model'

const TOP_SIZE = 3

/**
 * Top members by activity, for the network members banner — the per-member counterpart of
 * NetworkCommunityLeaderboardWidget, sharing its scoring vocabulary (see
 * leaderboardActivity.model).
 *
 * Deliberately more sober than the dashboard widget: it sits in a row of small stat cards, so no
 * confetti and no rank badges, just the medal, the name and what earned the points. It also does
 * NOT read the period filter — that context only exists on the dashboard, so the card lets the
 * API apply its default window (the current week) and says so in its subtitle.
 */
export const NetworkMemberLeaderboardCard = () => {
  const { t } = useTranslation()

  const { data, loading } = useQuery<
    NetworkMemberLeaderboardCardQuery,
    NetworkMemberLeaderboardCardQueryVariables
  >(NetworkMemberLeaderboardCardDocument, {
    variables: { limit: TOP_SIZE },
    fetchPolicy: 'cache-and-network',
  })

  const items = useMemo(
    () =>
      parseLeaderboardItems<MemberLeaderboardItem>(
        data?.networkMemberLeaderboard?.itemsJson
      ),
    [data?.networkMemberLeaderboard?.itemsJson]
  )

  const showInitialSkeleton = loading && data === undefined
  // The API already drops zero-score members, but a defensive check keeps an all-zero payload
  // from rendering a podium nobody earned.
  const hasPositiveScore = items.some((item) => (item.score ?? 0) > 0)

  return (
    <Card.Root rounded="2xl" bg="bg.panel">
      <Card.Body gap={3}>
        <Stack gap={0.5}>
          <HStack gap={2} color="fg.muted" textStyle="sm" fontWeight="medium">
            <Icon as={LuTrophy} boxSize={4} />
            <Text>{t('networks.members.leaderboard.title')}</Text>
          </HStack>
          <Text fontSize="xs" color="fg.subtle">
            {t('networks.members.leaderboard.description')}
          </Text>
        </Stack>

        {showInitialSkeleton ? (
          <Stack gap={2}>
            {Array.from({ length: TOP_SIZE }).map((_, index) => (
              <Skeleton key={`member-leaderboard-skeleton-${index}`} h="32px" />
            ))}
          </Stack>
        ) : items.length === 0 || !hasPositiveScore ? (
          <Text textStyle="sm" color="fg.muted">
            {t('networks.members.leaderboard.emptyNoActivity')}
          </Text>
        ) : (
          <Stack gap={2.5}>
            {items.map((item, index) => {
              const rank = index + 1
              const visual = getRankVisual(rank)
              const breakdownText = buildBreakdownText(item, t)
              const name =
                item.userFullname ??
                t('networks.members.leaderboard.unknownMember')

              return (
                <HStack
                  key={item.userId ?? `member-${index}`}
                  gap={3}
                  align="start"
                >
                  <Icon
                    as={LuMedal}
                    color={visual.medalColor}
                    boxSize={4}
                    mt="1px"
                    aria-label={t(getRankLabelKey(rank))}
                  />
                  <Avatar
                    size="xs"
                    name={name}
                    src={item.userAvatarUrl ?? undefined}
                  />
                  <Stack gap={0} flex="1" minW={0}>
                    <Text textStyle="sm" fontWeight="medium" truncate>
                      {name}
                    </Text>
                    {breakdownText ? (
                      <Text fontSize="xs" color="fg.muted" truncate>
                        {breakdownText}
                      </Text>
                    ) : null}
                  </Stack>
                  <Text
                    textStyle="sm"
                    fontWeight="bold"
                    whiteSpace="nowrap"
                    flexShrink={0}
                  >
                    {t('networks.leaderboard.points', {
                      score: formatScore(item.score),
                    })}
                  </Text>
                </HStack>
              )
            })}
          </Stack>
        )}
      </Card.Body>
    </Card.Root>
  )
}
