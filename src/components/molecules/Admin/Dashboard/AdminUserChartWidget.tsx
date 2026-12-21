import { useQuery } from '@apollo/client/react'
import { Chart, useChart } from '@chakra-ui/charts'
import { Card, HStack, Stack, Text } from '@chakra-ui/react'
import {
  addWeeks,
  endOfWeek,
  format,
  isAfter,
  isBefore,
  startOfWeek,
} from 'date-fns'
import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuTrendingUp } from 'react-icons/lu'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { usePeriodFilter } from '@/contexts/PeriodFilterContext'
import { UsersDocument } from '@/graphql/api/generated'

export const AdminUserChartWidget = () => {
  const { t } = useTranslation()
  const { getCurrentPeriodRange } = usePeriodFilter()

  const periodRange = getCurrentPeriodRange()

  const { data: allUsersData, loading } = useQuery(UsersDocument, {
    variables: {
      first: 1000,
    },
  })
  const chartData = useMemo(() => {
    if (!allUsersData?.users?.edges) return []

    const users = allUsersData.users.edges
      .map((edge) => edge.node)
      .filter(Boolean)
      .filter((user) => {
        if (!user?.createdAt) return false
        const createdAt = new Date(user.createdAt)
        return createdAt >= periodRange.start && createdAt <= periodRange.end
      })

    const weeklyData = []
    const start = periodRange.start
    const end = periodRange.end

    let current = startOfWeek(start, { weekStartsOn: 1 })

    while (
      startOfWeek(current, { weekStartsOn: 1 }).getTime() <=
      startOfWeek(end, { weekStartsOn: 1 }).getTime()
    ) {
      const weekStart = startOfWeek(current, { weekStartsOn: 1 })
      const weekEnd = endOfWeek(current, { weekStartsOn: 1 })

      const actualStart = isBefore(weekStart, periodRange.start)
        ? periodRange.start
        : weekStart
      const actualEnd = isAfter(weekEnd, periodRange.end)
        ? periodRange.end
        : weekEnd

      const weekUsers = users.filter((user) => {
        if (!user?.createdAt) return false
        const createdAt = new Date(user.createdAt)
        return createdAt >= actualStart && createdAt <= actualEnd
      })

      const confirmedUsers = weekUsers.filter((u) => u?.confirmed)
      const unconfirmedUsers = weekUsers.filter((u) => !u?.confirmed)

      weeklyData.push({
        week: format(current, 'dd/MM'),
        total: weekUsers.length,
        confirmed: confirmedUsers.length,
        unconfirmed: unconfirmedUsers.length,
        weekLabel: `Sem. ${format(current, 'dd/MM')}`,
      })

      current = addWeeks(current, 1)
    }

    return weeklyData
  }, [allUsersData, periodRange])

  const chart = useChart({
    data: chartData,
    series: [
      {
        name: 'total',
        color: 'blue.solid',
        label: t('admin:dashboard.userChart.totalUsers'),
      },
      {
        name: 'confirmed',
        color: 'green.solid',
        label: t('admin:dashboard.userChart.confirmedUsers'),
      },
      {
        name: 'unconfirmed',
        color: 'orange.solid',
        label: t('admin:dashboard.userChart.unconfirmedUsers'),
      },
    ],
  })

  if (loading) {
    return (
      <Card.Root>
        <Card.Body>
          <Stack gap="4">
            <HStack gap="2" alignItems="center">
              <LuTrendingUp />
              <Text fontWeight="medium">
                {t('admin:dashboard.userChart.title')}
              </Text>
            </HStack>
            <Text color="fg.muted">
              {t('admin:dashboard.userChart.loading')}
            </Text>
          </Stack>
        </Card.Body>
      </Card.Root>
    )
  }

  if (chartData.length === 0) {
    return (
      <Card.Root>
        <Card.Body>
          <Stack gap="4">
            <HStack gap="2" alignItems="center">
              <LuTrendingUp />
              <Text fontWeight="medium">
                {t('admin:dashboard.userChart.title')}
              </Text>
            </HStack>
            <Text color="fg.muted" textAlign="center" py="4">
              {t('admin:dashboard.userChart.noData')}
            </Text>
          </Stack>
        </Card.Body>
      </Card.Root>
    )
  }

  return (
    <Card.Root>
      <Card.Body>
        <Stack gap="4">
          <HStack gap="2" alignItems="center">
            <LuTrendingUp />
            <Text fontWeight="medium">
              {t('admin:dashboard.userChart.title')} -{' '}
              {t(`admin:dashboard.periodFilter.periods.${periodRange.label}`)}
            </Text>
          </HStack>

          <Chart.Root maxH="sm" chart={chart}>
            <LineChart data={chart.data}>
              <CartesianGrid stroke={chart.color('border')} vertical={false} />
              <XAxis
                axisLine={false}
                dataKey={chart.key('week')}
                tickFormatter={(value) => value}
                stroke={chart.color('border')}
                label={{
                  value: t('admin:dashboard.userChart.weekLabel'),
                  position: 'bottom',
                }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tickMargin={10}
                stroke={chart.color('border')}
                label={{
                  value: t('admin:dashboard.userChart.usersLabel'),
                  position: 'left',
                  angle: -90,
                }}
              />
              <Tooltip
                animationDuration={100}
                cursor={false}
                content={<Chart.Tooltip />}
              />
              <Legend content={<Chart.Legend />} />
              {chart.series.map((item) => (
                <Line
                  key={item.name}
                  isAnimationActive={false}
                  dataKey={chart.key(item.name)}
                  stroke={chart.color(item.color)}
                  strokeWidth={2}
                  dot={false}
                />
              ))}
            </LineChart>
          </Chart.Root>
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
