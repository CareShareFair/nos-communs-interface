import {
  Card,
  FormatNumber,
  HStack,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuMailPlus, LuUsers } from 'react-icons/lu'

import { Avatar, AvatarGroup } from '@/components/ui/avatar'

import { NetworkMemberLeaderboardCard } from './NetworkMemberLeaderboardCard'

export type NetworkMembersStatsMember = {
  id: string
  fullname?: string | null
  avatarUrl?: string | null
}

export type NetworkMembersStatsCardsProps = {
  activeMembersCount: number
  pendingInvitationsCount: number
  /** A few members to preview as an avatar stack. */
  previewMembers: NetworkMembersStatsMember[]
}

const StatCard = ({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode
  label: string
  children: React.ReactNode
}) => (
  <Card.Root rounded="2xl" bg="bg.panel">
    <Card.Body gap={3}>
      <HStack gap={2} color="fg.muted" textStyle="sm" fontWeight="medium">
        {icon}
        <Text>{label}</Text>
      </HStack>
      {children}
    </Card.Body>
  </Card.Root>
)

/** Stats banner shown above the network members tables (network scope only). */
export const NetworkMembersStatsCards = ({
  activeMembersCount,
  pendingInvitationsCount,
  previewMembers,
}: NetworkMembersStatsCardsProps) => {
  const { t } = useTranslation()
  const overflow = activeMembersCount - previewMembers.length

  return (
    // `alignItems="start"` so the two counters keep their natural height next to the taller
    // leaderboard instead of being stretched to match it.
    <SimpleGrid columns={{ base: 1, md: 3 }} gap={4} alignItems="start">
      <StatCard
        icon={<LuUsers size={16} />}
        label={t('networks.members.stats.activeMembers')}
      >
        <HStack gap={4} align="center">
          <Text textStyle="3xl" fontWeight="bold" lineHeight="1">
            <FormatNumber value={activeMembersCount} />
          </Text>
          {previewMembers.length > 0 && (
            <AvatarGroup size="sm" gap="0" spaceX="-3">
              {previewMembers.map((member) => (
                <Avatar
                  key={member.id}
                  name={member.fullname ?? undefined}
                  src={member.avatarUrl ?? undefined}
                />
              ))}
              {overflow > 0 && <Avatar fallback={`+${overflow}`} />}
            </AvatarGroup>
          )}
        </HStack>
      </StatCard>

      <StatCard
        icon={<LuMailPlus size={16} />}
        label={t('networks.members.stats.pendingInvitations')}
      >
        <Stack gap={1}>
          <Text textStyle="3xl" fontWeight="bold" lineHeight="1">
            <FormatNumber value={pendingInvitationsCount} />
          </Text>
        </Stack>
      </StatCard>

      {/* Replaces the former seats gauge: seats count COMMUNITIES, not members, so it never
          belonged in a members banner. */}
      <NetworkMemberLeaderboardCard />
    </SimpleGrid>
  )
}
