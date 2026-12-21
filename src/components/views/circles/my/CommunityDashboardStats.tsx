import { useQuery } from '@apollo/client/react'
import { Card, Icon, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuClipboardList, LuUsers, LuWrench } from 'react-icons/lu'

import { MembersSparklineStat } from '@/components/molecules/Dashboard/MembersSparklineStat'
import { Button } from '@/components/ui/button'
import { useCircle } from '@/contexts/Circles/CommunityContext'
import {
  CommunityDashboardStatsDocument,
  CommunityDashboardStatsQuery,
} from '@/graphql/api/generated'
import { useRefetchOnWindowFocus } from '@/hooks/useRefetchOnWindowFocus'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'
import { getPreferredMyBookingsListPath } from '@/utils/myBookingsNavigationPreference'

type CommunityDashboardStatItem = {
  title: string
  value: string
  icon: React.ReactElement
  colorPalette: string
  href?: string
  actionLabel?: string
  secondary?: React.ReactNode
  sparkline?: React.ReactNode
}

const formatValue = (value?: number | null) =>
  value === null || value === undefined ? '---' : value.toString()

const CommunityDashboardStatCard = ({
  title,
  value,
  icon,
  colorPalette,
  href,
  actionLabel,
  secondary,
  sparkline,
}: CommunityDashboardStatItem) => (
  <Card.Root overflow="hidden">
    <Card.Body gap="3">
      <Icon size="lg" color={`${colorPalette}.solid`}>
        {icon}
      </Icon>
      <Stack gap="0" flex="1" justify="flex-end">
        <Text
          textStyle={{ base: '3xl', md: '4xl' }}
          fontWeight="bold"
          color="fg"
        >
          {value}
        </Text>
        <Text fontSize="sm" color="fg.muted">
          {title}
        </Text>
      </Stack>
      {secondary}
    </Card.Body>
    {sparkline}
    {href && actionLabel && (
      <Card.Footer justifyContent="flex-end">
        <Button size="sm" variant="subtle" colorPalette={colorPalette} asChild>
          <Link to={href}>{actionLabel}</Link>
        </Button>
      </Card.Footer>
    )}
  </Card.Root>
)

export const CommunityDashboardStats = () => {
  const { t } = useTranslation()
  const { community } = useCircle()
  const { data, refetch } = useQuery<CommunityDashboardStatsQuery>(
    CommunityDashboardStatsDocument,
    {
      fetchPolicy: 'cache-and-network',
    }
  )
  useRefetchOnWindowFocus(refetch)

  const bookingPendingCount = data?.materialBookingsStatistic?.pendingCount

  const membersHref = community
    ? generatePath(CommunitiesRoutes.Members, { slug: community.slug })
    : undefined

  const stats = [
    {
      title: t('communities.dashboard.stats.members'),
      value: formatValue(data?.usersStatistic?.totalCount),
      icon: <LuUsers />,
      colorPalette: 'blue',
      href: membersHref,
      actionLabel: t('communities.dashboard.stats.members'),
      sparkline: (
        <MembersSparklineStat
          timelineJson={data?.usersStatistic?.timelineJson}
          color="brand.solid"
        />
      ),
    },
    {
      title: t('communities.dashboard.stats.materials_in_scope'),
      value: formatValue(data?.materialsStatistic?.totalCount),
      icon: <LuWrench />,
      colorPalette: 'orange',
      href: community
        ? generatePath(CommunitiesRoutes.Materials, { slug: community.slug })
        : undefined,
      actionLabel: t('menu.my.materials', { context: 'circle' }),
      secondary: (
        <Text fontSize="xs" color="fg.muted">
          {t('communities.dashboard.stats.materials_owned_by_community')} :{' '}
          {formatValue(data?.materialsStatistic?.ownedByCircleCount)}
        </Text>
      ),
      sparkline: (
        <MembersSparklineStat
          timelineJson={data?.materialsStatistic?.timelineJson}
          color="orange.solid"
        />
      ),
    },
    {
      title: t('communities.dashboard.stats.bookings'),
      value: formatValue(data?.materialBookingsStatistic?.totalCount),
      icon: <LuClipboardList />,
      colorPalette: 'teal',
      href: community
        ? getPreferredMyBookingsListPath({
            pathname: generatePath(CommunitiesRoutes.BookingAsOwner, {
              slug: community.slug,
            }),
            slug: community.slug,
          })
        : undefined,
      actionLabel: t('menu.my.bookings', { context: 'circle' }),
      secondary: (
        <Text fontSize="xs" color="fg.muted">
          {t('pooling.booking.status_pending')} :{' '}
          {formatValue(bookingPendingCount)}
        </Text>
      ),
      sparkline: (
        <MembersSparklineStat
          timelineJson={data?.materialBookingsStatistic?.timelineJson}
          color="brand.solid"
        />
      ),
    },
  ]

  return (
    <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} gap="6">
      {stats.map((stat) => (
        <CommunityDashboardStatCard key={stat.title} {...stat} />
      ))}
    </SimpleGrid>
  )
}
