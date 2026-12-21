import { useQuery } from '@apollo/client/react'
import { Grid, SimpleGrid, Stack } from '@chakra-ui/react'
import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuClipboardList, LuMapPin, LuUsers, LuWrench } from 'react-icons/lu'

import { MembersSparklineStat } from '@/components/molecules/Dashboard/MembersSparklineStat'
import { PeriodFilterSelector } from '@/components/molecules/Dashboard/PeriodFilterSelector'
import { StatisticsQuery } from '@/graphql/api/generated'
import { StatisticsDocument } from '@/graphql/api/generated'
import { useRefetchOnWindowFocus } from '@/hooks/useRefetchOnWindowFocus'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'

import { AdminRecentUsersWidget } from './AdminRecentUsersWidget'
import { AdminStatsCard } from './AdminStatsCard'
import { AdminUserChartWidget } from './AdminUserChartWidget'
import { AdminUserStatsWidget } from './AdminUserStatsWidget'

export const AdminDashboardStats = () => {
  const { t } = useTranslation()
  const [statistics, setStatistics] = useState<StatisticsQuery>()

  const { data, refetch } = useQuery<StatisticsQuery>(StatisticsDocument, {
    fetchPolicy: 'cache-and-network',
  })
  useRefetchOnWindowFocus(refetch)

  useEffect(() => {
    if (!data) return
    setStatistics(data)
  }, [data])

  const statsData: Array<{
    title: string
    value: string
    icon: React.ReactElement
    href?: string
    colorPalette: string
    secondary?: React.ReactNode
    sparkline?: React.ReactNode
  }> = [
    {
      title: t('admin:statistics.users'),
      value: statistics?.usersStatistic?.totalCount?.toString() || '---',
      icon: <LuUsers />,
      href: AdminRoutes.Users,
      colorPalette: 'blue',
      sparkline: (
        <MembersSparklineStat
          timelineJson={statistics?.usersStatistic?.timelineJson}
          color="brand.solid"
        />
      ),
    },
    {
      title: t('admin:statistics.communities'),
      value: statistics?.circlesStatistic?.totalCount?.toString() || '---',
      icon: <LuMapPin />,
      href: AdminRoutes.Communities,
      colorPalette: 'purple',
      sparkline: (
        <MembersSparklineStat
          timelineJson={statistics?.circlesStatistic?.timelineJson}
          color="brand.solid"
        />
      ),
    },
    {
      title: t('admin:statistics.materials'),
      value: statistics?.materialsStatistic?.totalCount?.toString() || '---',
      icon: <LuWrench />,
      colorPalette: 'orange',
      sparkline: (
        <MembersSparklineStat
          timelineJson={statistics?.materialsStatistic?.timelineJson}
          color="orange.solid"
        />
      ),
    },
    {
      title: t('admin:statistics.bookings'),
      value:
        statistics?.materialBookingsStatistic?.totalCount?.toString() || '---',
      icon: <LuClipboardList />,
      colorPalette: 'teal',
      sparkline: (
        <MembersSparklineStat
          timelineJson={statistics?.materialBookingsStatistic?.timelineJson}
          color="brand.solid"
        />
      ),
    },
  ]

  return (
    <Stack gap="6">
      <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} gap="6">
        {statsData.map((stat) => (
          <AdminStatsCard
            key={stat.title}
            title={stat.title}
            value={stat.value}
            icon={stat.icon}
            href={stat.href}
            colorPalette={stat.colorPalette}
            secondary={stat.secondary}
            sparkline={stat.sparkline}
          />
        ))}
      </SimpleGrid>

      <PeriodFilterSelector />

      <Grid
        templateColumns={{ base: '1fr', lg: '2fr 1fr' }}
        gap="6"
        alignItems="start"
      >
        <Stack gap="6">
          <AdminUserStatsWidget />
          <AdminUserChartWidget />
        </Stack>
        <AdminRecentUsersWidget />
      </Grid>
    </Stack>
  )
}
