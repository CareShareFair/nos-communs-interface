import { useQuery } from '@apollo/client/react'
import { Card, Icon, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { LuClipboardList, LuMapPin, LuUsers, LuWrench } from 'react-icons/lu'

import { MembersSparklineStat } from '@/components/molecules/Dashboard/MembersSparklineStat'
import { Button } from '@/components/ui/button'
import {
  NetworkDashboardStatsDocument,
  NetworkDashboardStatsQuery,
  NetworkShowView_NetworkQuery,
} from '@/graphql/api/generated'
import { useRefetchOnWindowFocus } from '@/hooks/useRefetchOnWindowFocus'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'
import { getPreferredMyBookingsListPath } from '@/utils/myBookingsNavigationPreference'

type NetworkNode = NonNullable<NetworkShowView_NetworkQuery['network']>

const formatValue = (value?: number | null): string =>
  value === null || value === undefined ? '---' : value.toString()

type NetworkDashboardStatItem = {
  title: string
  value: string
  icon: ReactElement
  colorPalette: string
  subtitle?: string
  secondary?: React.ReactNode
  href?: string
  actionLabel?: string
  sparkline?: React.ReactNode
}

const NetworkDashboardStatCard = ({
  title,
  value,
  icon,
  colorPalette,
  subtitle,
  secondary,
  href,
  actionLabel,
  sparkline,
}: NetworkDashboardStatItem) => (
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
        {subtitle ? (
          <Text fontSize="xs" color="fg.muted">
            {subtitle}
          </Text>
        ) : null}
        {secondary}
      </Stack>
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

export const NetworkDashboardStats = ({
  network,
}: {
  network: NetworkNode
}) => {
  const { t } = useTranslation()
  const { data, refetch } = useQuery<NetworkDashboardStatsQuery>(
    NetworkDashboardStatsDocument,
    {
      fetchPolicy: 'cache-and-network',
    }
  )
  useRefetchOnWindowFocus(refetch)

  const bookingPendingCount = data?.materialBookingsStatistic?.pendingCount

  const materialsPath = generatePath(NetworksRoutes.Materials, {
    slug: network.slug,
  })
  const bookingsPath = getPreferredMyBookingsListPath({
    pathname: generatePath(NetworksRoutes.BookingAsOwner, {
      slug: network.slug,
    }),
    slug: network.slug,
  })

  const stats: NetworkDashboardStatItem[] = [
    {
      title: t('networks.dashboard.stats.communities'),
      value: formatValue(data?.circlesStatistic?.totalCount ?? 0),
      icon: <LuMapPin />,
      colorPalette: 'purple',
      href: generatePath(NetworksRoutes.MyShow, { slug: network.slug }),
      actionLabel: t('networks.dashboard.stats.communities'),
      sparkline: (
        <MembersSparklineStat
          timelineJson={data?.circlesStatistic?.timelineJson}
          color="brand.solid"
        />
      ),
    },
    {
      title: t('networks.dashboard.stats.members'),
      value: formatValue(data?.usersStatistic?.totalCount ?? 0),
      icon: <LuUsers />,
      colorPalette: 'blue',
      href: generatePath(NetworksRoutes.Members, {
        slug: network.slug,
        communitySlug: null,
      }),
      actionLabel: t('networks.dashboard.stats.members'),
      sparkline: (
        <MembersSparklineStat
          timelineJson={data?.usersStatistic?.timelineJson}
          color="brand.solid"
        />
      ),
    },
    {
      title: t('networks.dashboard.stats.materials'),
      value: formatValue(data?.materialsStatistic?.totalCount ?? 0),
      icon: <LuWrench />,
      colorPalette: 'orange',
      href: materialsPath,
      actionLabel: t('menu.my.materials', { context: 'circle' }),
      secondary: (
        <Text fontSize="xs" color="fg.muted">
          {t('networks.dashboard.stats.materials_owned_by_communities')} :{' '}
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
      title: t('networks.dashboard.stats.bookings'),
      value: formatValue(data?.materialBookingsStatistic?.totalCount ?? 0),
      icon: <LuClipboardList />,
      colorPalette: 'teal',
      href: bookingsPath,
      actionLabel: t('menu.my.bookings', { context: 'circle' }),
      subtitle: t('networks.dashboard.stats.pendingHint', {
        count: bookingPendingCount ?? 0,
      }),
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
        <NetworkDashboardStatCard key={stat.title} {...stat} />
      ))}
    </SimpleGrid>
  )
}
