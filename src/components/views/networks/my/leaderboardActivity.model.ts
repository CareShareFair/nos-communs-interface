/**
 * Shared vocabulary of the activity leaderboards.
 *
 * The API scores communities and members with one policy (`CommunityActivityScoreWeights` on the
 * back), so the two widgets must present it with one vocabulary too: same rank labels, same
 * breakdown wording, same rounding. Anything circle- or member-specific stays in the widget.
 */

/** The six activities the API counts, shared by both rankings. */
export type ActivityLeaderboardItem = {
  rcCount?: number | null
  alertsCount?: number | null
  optionsCount?: number | null
  equipmentCount?: number | null
  requestsCount?: number | null
  confirmedOrFinishedCount?: number | null
  score?: number | null
}

export type CommunityLeaderboardItem = ActivityLeaderboardItem & {
  circleId?: string | null
  circleSlug?: string | null
  circleName?: string | null
}

export type MemberLeaderboardItem = ActivityLeaderboardItem & {
  userId?: string | null
  userFullname?: string | null
  userAvatarUrl?: string | null
}

type GoldConfettiParticle = {
  left: string
  top: string
  size: string
  delay: string
}

export const formatScore = (score?: number | null): string => {
  if (score === null || score === undefined) {
    return '0'
  }

  return Number.isInteger(score) ? score.toString() : score.toFixed(1)
}

/**
 * The API ships the ranking as a JSON string, so a malformed payload must degrade to "no
 * activity" rather than break the page that hosts the card.
 */
export const parseLeaderboardItems = <T extends ActivityLeaderboardItem>(
  itemsJson?: string | null
): T[] => {
  if (!itemsJson) return []

  try {
    const parsed = JSON.parse(itemsJson)
    return Array.isArray(parsed) ? (parsed as T[]) : []
  } catch {
    return []
  }
}

/** Ordered so the sentence reads the same for a community and for a member. */
const BREAKDOWN_PARTS = [
  ['rc', 'rcCount'],
  ['alerts', 'alertsCount'],
  ['equipment', 'equipmentCount'],
  ['options', 'optionsCount'],
  ['requests', 'requestsCount'],
  ['confirmedOrFinished', 'confirmedOrFinishedCount'],
] as const satisfies ReadonlyArray<
  readonly [string, keyof ActivityLeaderboardItem]
>

export const buildBreakdownText = (
  item: ActivityLeaderboardItem,
  t: (key: string, params?: Record<string, unknown>) => string
): string =>
  BREAKDOWN_PARTS.filter(([, countKey]) => (item[countKey] ?? 0) > 0)
    .map(([label, countKey]) =>
      t(`networks.leaderboard.breakdownLabels.${label}`, {
        count: item[countKey] ?? 0,
      })
    )
    .join(' · ')

export const getRankVisual = (rank: number) => {
  if (rank === 1) {
    return {
      borderColor: 'brand.400',
      medalColor: 'brand.400',
      badgeColor: 'brand.400',
      bg: 'bg.subtle',
    }
  }

  if (rank === 2) {
    return {
      borderColor: 'gray.400',
      medalColor: 'gray.500',
      badgeColor: 'gray.500',
      bg: 'gray.subtle',
    }
  }

  return {
    borderColor: 'orange.400',
    medalColor: 'orange.500',
    badgeColor: 'orange.500',
    bg: 'orange.subtle',
  }
}

export const getRankLabelKey = (rank: number): string => {
  if (rank === 1) return 'networks.leaderboard.position.first'
  if (rank === 2) return 'networks.leaderboard.position.second'
  return 'networks.leaderboard.position.third'
}

export const goldConfettiParticles: GoldConfettiParticle[] = [
  { left: '9%', top: '70%', size: '7px', delay: '0s' },
  { left: '18%', top: '45%', size: '6px', delay: '1.2s' },
  { left: '30%', top: '78%', size: '8px', delay: '2.1s' },
  { left: '42%', top: '38%', size: '6px', delay: '3.3s' },
  { left: '54%', top: '72%', size: '7px', delay: '4.6s' },
  { left: '65%', top: '42%', size: '5px', delay: '5.4s' },
  { left: '77%', top: '76%', size: '7px', delay: '6.7s' },
  { left: '89%', top: '50%', size: '6px', delay: '7.8s' },
]
